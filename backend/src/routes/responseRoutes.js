const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    submitResponse,
    getSurveyResponses
} = require("../controllers/responseController");

// Submit a survey response
router.post("/:surveyId", submitResponse);

// Get responses (survey owner only)
router.get("/:surveyId", protect, getSurveyResponses);

module.exports = router;