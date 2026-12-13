const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    createSurvey,
    getMySurveys,
    getSurveyById,
    getPublicSurveyById,
    updateSurvey,
    deleteSurvey
} = require("../controllers/surveyController");

// Public route (No authentication required)
router.get("/public/:id", getPublicSurveyById);

// Apply authentication to all routes below
router.use(protect);

// Create Survey
router.post("/", createSurvey);

// Get all user's surveys
router.get("/", getMySurveys);

// Get a single survey
router.get("/:id", getSurveyById);

// Update Survey
router.put("/:id", updateSurvey);

// Delete Survey
router.delete("/:id", deleteSurvey);

module.exports = router;