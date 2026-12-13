
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const {
    suggestQuestions,
    generateSurvey,
    improveQuestions,
    getLiveSuggestions,
    interpretCommand
} = require("../controllers/questraController");


// Protect all QUESTRA AI endpoints
router.use(protect);

// Existing AI features
router.post("/suggest", suggestQuestions);
router.post("/generate", generateSurvey);
router.post("/improve", improveQuestions);

// New automatic live suggestions
router.post("/live-suggestions", getLiveSuggestions);
router.post("/command", interpretCommand);

module.exports = router;
