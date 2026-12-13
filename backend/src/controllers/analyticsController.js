
const Survey = require("../models/Survey");
const Response = require("../models/Response");
const apiResponse = require("../utils/apiResponse");

// Get Survey Analytics
const getSurveyAnalytics = async (req, res) => {
    try {
        const survey = await Survey.findOne({
            _id: req.params.surveyId,
            creator: req.user._id
        });

        if (!survey) {
            return apiResponse(
                res,
                404,
                false,
                "Survey not found."
            );
        }

        const responses = await Response.find({
            survey: survey._id
        }).sort({ submittedAt: -1 });

        const totalResponses = responses.length;

        const questionAnalytics = survey.questions.map(question => {
            const answers = [];

            responses.forEach(response => {
                const answer = response.answers.find(
                    item =>
                        item.questionId.toString() ===
                        question._id.toString()
                );

                if (answer && answer.answer !== null &&
                    answer.answer !== undefined) {
                    answers.push(answer.answer);
                }
            });

            const questionType = question.questionType;

            // TEXT QUESTION
            if (questionType === "text") {
                return {
                    questionId: question._id,
                    question: question.questionText,
                    questionType,
                    totalAnswers: answers.length,
                    answers
                };
            }

            // RATING QUESTION
            if (questionType === "rating") {
                const distribution = {};

                answers.forEach(answer => {
                    const rating = String(answer);

                    distribution[rating] =
                        (distribution[rating] || 0) + 1;
                });

                const ratingDistribution = Object.entries(distribution)
                    .map(([rating, count]) => ({
                        rating: Number(rating),
                        count,
                        percentage: totalResponses > 0
                            ? Number(((count / totalResponses) * 100).toFixed(1))
                            : 0
                    }))
                    .sort((a, b) => a.rating - b.rating);

                return {
                    questionId: question._id,
                    question: question.questionText,
                    questionType,
                    totalAnswers: answers.length,
                    ratingDistribution
                };
            }

            // MULTIPLE CHOICE, CHECKBOX, DROPDOWN, YES/NO
            const options = questionType === "yes-no"
                ? ["Yes", "No"]
                : question.options || [];

            const optionCounts = {};

            options.forEach(option => {
                optionCounts[option] = 0;
            });

            answers.forEach(answer => {
                const selectedOptions = Array.isArray(answer)
                    ? answer
                    : [answer];

                selectedOptions.forEach(selected => {
                    const value = String(selected);

                    if (Object.prototype.hasOwnProperty.call(
                        optionCounts,
                        value
                    )) {
                        optionCounts[value]++;
                    }
                });
            });

            const optionAnalytics = options.map(option => {
                const count = optionCounts[option] || 0;

                return {
                    option,
                    count,
                    percentage: totalResponses > 0
                        ? Number(((count / totalResponses) * 100).toFixed(1))
                        : 0
                };
            });

            return {
                questionId: question._id,
                question: question.questionText,
                questionType,
                totalAnswers: answers.length,
                optionAnalytics
            };
        });

        return apiResponse(
            res,
            200,
            true,
            "Analytics retrieved successfully.",
            {
                surveyTitle: survey.title,
                totalQuestions: survey.questions.length,
                totalResponses,
                responses,
                questionAnalytics
            }
        );

    } catch (error) {
        return apiResponse(
            res,
            500,
            false,
            error.message
        );
    }
};

module.exports = {
    getSurveyAnalytics
};
