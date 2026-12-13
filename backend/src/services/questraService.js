
const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const MODEL = "gemini-3.5-flash-lite";

// ==========================================
// NORMAL TEXT RESPONSE
// Existing Suggest / Generate / Improve
// ==========================================

async function generateAIResponse(prompt) {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Gemini API key is not configured.");
    }

    const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt
    });

    return response.text;
}

// ==========================================
// STRUCTURED JSON RESPONSE
// Live Suggestions
// ==========================================

async function generateAIStructuredResponse(prompt) {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Gemini API key is not configured.");
    }

    const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json"
        }
    });

    const rawText = response.text;

    if (!rawText) {
        throw new Error("Gemini returned an empty response.");
    }

    try {
        return JSON.parse(rawText);
    } catch (error) {
        // Fallback in case the model includes code fences.
        const cleanedText = rawText
            .replace(/```json/gi, "")
            .replace(/```/g, "")
            .trim();

        return JSON.parse(cleanedText);
    }
}

module.exports = {
    generateAIResponse,
    generateAIStructuredResponse
};
