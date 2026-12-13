const Survey = require("../models/Survey");
const apiResponse = require("../utils/apiResponse");

// Create Survey
const createSurvey = async (req, res) => {
    try {

        const { title, description, questions, status } = req.body;

        // 1. Validate Title
        if (!title || !title.trim()) {
            return apiResponse(
                res,
                400,
                false,
                "Survey title is required."
            );
        }

        if (title.trim().length < 2 || title.trim().length > 100) {
            return apiResponse(
                res,
                400,
                false,
                "Survey title must be between 2 and 100 characters."
            );
        }

        // 2. Validate Status
        const surveyStatus = status || "draft";

        const allowedStatuses = [
            "draft",
            "published",
            "closed"
        ];

        if (!allowedStatuses.includes(surveyStatus)) {
            return apiResponse(
                res,
                400,
                false,
                "Invalid survey status."
            );
        }

        // 3. Validate Questions Array
        if (questions !== undefined && !Array.isArray(questions)) {
            return apiResponse(
                res,
                400,
                false,
                "Questions must be an array."
            );
        }

        const surveyQuestions = questions || [];

        // 4. Published Survey Must Have Questions
        if (
            surveyStatus === "published" &&
            surveyQuestions.length === 0
        ) {
            return apiResponse(
                res,
                400,
                false,
                "A published survey must contain at least one question."
            );
        }

        // 5. Validate Individual Questions
        const allowedQuestionTypes = [
            "text",
            "multiple-choice",
            "checkbox",
            "dropdown",
            "rating",
            "yes-no"
        ];

        for (const question of surveyQuestions) {

            if (
                !question.questionText ||
                !question.questionText.trim()
            ) {
                return apiResponse(
                    res,
                    400,
                    false,
                    "Every question must have question text."
                );
            }

            if (!allowedQuestionTypes.includes(question.questionType)) {
                return apiResponse(
                    res,
                    400,
                    false,
                    "Invalid question type."
                );
            }

            // Validate Options for Choice Questions
            if (
                ["multiple-choice", "checkbox", "dropdown"].includes(
                    question.questionType
                )
            ) {

                if (
                    !Array.isArray(question.options) ||
                    question.options.length < 2 ||
                    question.options.some(
                        option => typeof option !== "string" || !option.trim()
                    )
                ) {
                    return apiResponse(
                        res,
                        400,
                        false,
                        "Choice questions must contain at least two valid options."
                    );
                }
            }
        }

        // 6. Create Survey
        const survey = await Survey.create({

            title: title.trim(),
            description: description || "",
            questions: surveyQuestions,
            creator: req.user._id,
            status: surveyStatus,
            isPublished: surveyStatus === "published"

        });

        return apiResponse(
            res,
            201,
            true,
            "Survey created successfully.",
            survey
        );

    } catch (error) {

        console.error("Create Survey Error:", error);

        return apiResponse(
            res,
            400,
            false,
            error.message || "Unable to create survey."
        );
    }
};
// Get All User Surveys
const getMySurveys = async (req, res) => {
    try {
        const surveys = await Survey.find({
            creator: req.user._id
        }).sort({ createdAt: -1 });

        return apiResponse(res, 200, true, "Surveys retrieved successfully.", surveys);

    } catch (error) {
        return apiResponse(res, 500, false, error.message);
    }
};

// Get Single Survey (Authenticated)
const getSurveyById = async (req, res) => {
    try {
        const survey = await Survey.findOne({
            _id: req.params.id,
            creator: req.user._id
        });

        if (!survey) {
            return apiResponse(res, 404, false, "Survey not found.");
        }

        return apiResponse(res, 200, true, "Survey retrieved successfully.", survey);

    } catch (error) {
        return apiResponse(res, 500, false, error.message);
    }
};

// Get Public Survey (No Authentication Required)
const getPublicSurveyById = async (req, res) => {
    try {
        const survey = await Survey.findOne({
    _id: req.params.id,
    status: "published",
    $or: [
        { expiresAt: null },
        { expiresAt: { $gt: new Date() } }
    ]
}).select("title description questions status createdAt expiresAt");

        if (!survey) {
            return apiResponse(
                res,
                404,
                false,
                "Survey not found or is not publicly available."
            );
        }

        return apiResponse(
            res,
            200,
            true,
            "Public survey retrieved successfully.",
            survey
        );

    } catch (error) {
        return apiResponse(res, 500, false, error.message);
    }
};

// Update Survey
const updateSurvey = async (req, res) => {
    try {

        const { title, description, questions, status, expiresAt } = req.body;

        // 1. Find Survey Owned by Current User
        const survey = await Survey.findOne({
            _id: req.params.id,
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

        // 2. Prepare Updated Values
        const updatedTitle = title !== undefined
            ? title
            : survey.title;

        const updatedQuestions = questions !== undefined
            ? questions
            : survey.questions;

        const updatedStatus = status !== undefined
            ? status
            : survey.status;

        // 3. Validate Title
        if (
            typeof updatedTitle !== "string" ||
            !updatedTitle.trim()
        ) {
            return apiResponse(
                res,
                400,
                false,
                "Survey title is required."
            );
        }

        if (
            updatedTitle.trim().length < 2 ||
            updatedTitle.trim().length > 100
        ) {
            return apiResponse(
                res,
                400,
                false,
                "Survey title must be between 2 and 100 characters."
            );
        }

        // 4. Validate Status
        const allowedStatuses = [
            "draft",
            "published",
            "closed"
        ];

        if (!allowedStatuses.includes(updatedStatus)) {
            return apiResponse(
                res,
                400,
                false,
                "Invalid survey status."
            );
        }

        // 5. Validate Questions Array
        if (!Array.isArray(updatedQuestions)) {
            return apiResponse(
                res,
                400,
                false,
                "Questions must be an array."
            );
        }

        // 6. Published Survey Must Have Questions
        if (
            updatedStatus === "published" &&
            updatedQuestions.length === 0
        ) {
            return apiResponse(
                res,
                400,
                false,
                "A published survey must contain at least one question."
            );
        }

        // 7. Validate Individual Questions
        const allowedQuestionTypes = [
            "text",
            "multiple-choice",
            "checkbox",
            "dropdown",
            "rating",
            "yes-no"
        ];

        for (const question of updatedQuestions) {

            if (
                !question.questionText ||
                typeof question.questionText !== "string" ||
                !question.questionText.trim()
            ) {
                return apiResponse(
                    res,
                    400,
                    false,
                    "Every question must have valid question text."
                );
            }

            if (!allowedQuestionTypes.includes(question.questionType)) {
                return apiResponse(
                    res,
                    400,
                    false,
                    "Invalid question type."
                );
            }

            if (
                ["multiple-choice", "checkbox", "dropdown"].includes(
                    question.questionType
                )
            ) {

                if (
                    !Array.isArray(question.options) ||
                    question.options.length < 2 ||
                    question.options.some(
                        option =>
                            typeof option !== "string" ||
                            !option.trim()
                    )
                ) {
                    return apiResponse(
                        res,
                        400,
                        false,
                        "Choice questions must contain at least two valid options."
                    );
                }
            }
        }

        // 8. Apply Validated Changes
        survey.title = updatedTitle.trim();

        if (description !== undefined) {
            survey.description = description;
        }

        survey.questions = updatedQuestions;
        survey.status = updatedStatus;
        survey.isPublished = updatedStatus === "published";

        if (expiresAt !== undefined) {
            survey.expiresAt = expiresAt || null;
        }

        // 9. Save Updated Survey
        await survey.save();

        return apiResponse(
            res,
            200,
            true,
            "Survey updated successfully.",
            survey
        );

    } catch (error) {

        console.error("Update Survey Error:", error);

        return apiResponse(
            res,
            400,
            false,
            error.message || "Unable to update survey."
        );
    }
};
// Delete Survey
const deleteSurvey = async (req, res) => {
    try {
        const survey = await Survey.findOneAndDelete({
            _id: req.params.id,
            creator: req.user._id
        });

        if (!survey) {
            return apiResponse(res, 404, false, "Survey not found.");
        }

        return apiResponse(res, 200, true, "Survey deleted successfully.");

    } catch (error) {
        return apiResponse(res, 500, false, error.message);
    }
};

module.exports = {
    createSurvey,
    getMySurveys,
    getSurveyById,
    getPublicSurveyById,
    updateSurvey,
    deleteSurvey
};