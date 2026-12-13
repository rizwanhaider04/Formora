const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const { getSurveyAnalytics } = require("../controllers/analyticsController");

// Get survey analytics
router.get("/:surveyId", protect, getSurveyAnalytics);

module.exports = router;