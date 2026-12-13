const Response = require("../models/Response");
const Survey = require("../models/Survey");
const apiResponse = require("../utils/apiResponse");

// Submit Survey Response
const submitResponse = async (req, res) => {
    try {
        const { answers } = req.body;
        const { surveyId } = req.params;

        const survey = await Survey.findById(surveyId);

        if (!survey) {
            return apiResponse(res, 404, false, "Survey not found.");
        }

        if (survey.status !== "published") {
            return apiResponse(res, 400, false, "This survey is not accepting responses.");
        }

        if (!Array.isArray(answers) || answers.length === 0) {
            return apiResponse(res, 400, false, "Please provide survey answers.");
        }

        const response = await Response.create({
            survey: surveyId,
            respondent: req.user ? req.user._id : null,
            answers
        });

        return apiResponse(
            res,
            201,
            true,
            "Response submitted successfully.",
            response
        );

    } catch (error) {
        return apiResponse(res, 500, false, error.message);
    }
};

// Get Responses for a Survey
// Get Responses for a Survey
const getSurveyResponses = async (req, res) => {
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
        })
        .populate("respondent", "name email")
        .sort({ submittedAt: -1 });

        return apiResponse(
            res,
            200,
            true,
            "Responses retrieved successfully.",
            responses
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
    submitResponse,
    getSurveyResponses
};