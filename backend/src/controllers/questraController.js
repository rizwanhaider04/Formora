const {
    generateAIResponse,
    generateAIStructuredResponse
} = require("../services/questraService");

// ==========================================
// SHARED CONSTANTS
// ==========================================

const ALLOWED_QUESTION_TYPES = [
    "text",
    "multiple-choice",
    "checkbox",
    "dropdown",
    "rating",
    "yes-no"
];

const ALLOWED_PAGES = [
    "suggest",
    "generate",
    "improve",
    "create",
    "general"
];

const clamp = (value, min, max, fallback) => {
    const number = Number(value);

    if (!Number.isFinite(number)) return fallback;

    return Math.min(Math.max(Math.floor(number), min), max);
};

// ==========================================
// 1. SUGGEST SURVEY QUESTIONS
// ==========================================

const suggestQuestions = async (req, res) => {
    try {
        const {
            topic,
            existingQuestions = [],
            count = 8,
            questionType = null
        } = req.body;

        if (
            typeof topic !== "string" ||
            !topic.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a survey topic."
            });
        }

        const requestedType = ALLOWED_QUESTION_TYPES.includes(questionType)
            ? questionType
            : null;

        const safeCount = clamp(count, 1, 15, 8);

        const previousQuestions = Array.isArray(existingQuestions)
            ? existingQuestions
                .map(item => {
                    if (typeof item === "string") return item;

                    if (
                        item &&
                        typeof item.questionText === "string"
                    ) {
                        return item.questionText;
                    }

                    return "";
                })
                .map(item => item.trim())
                .filter(Boolean)
            : [];

        const prompt = `
You are QUESTRA, an intelligent survey design assistant.

Generate exactly ${safeCount} high-quality survey questions.

SURVEY TOPIC:
${topic.trim()}

ALREADY GENERATED QUESTIONS:
${previousQuestions.length
        ? previousQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n")
        : "None"}

REQUIREMENTS:

1. Questions must directly relate to the survey topic.
2. Do not repeat existing questions.
3. Use clear, professional and unbiased wording.
4. Use only these question types:
   text, multiple-choice, checkbox, dropdown, rating, yes-no.
5. Multiple-choice, checkbox and dropdown need 3 to 5 options.
6. Rating questions use a scale from 1 to 5.
7. Yes-no questions use ["Yes", "No"].
8. Text questions use an empty options array.
9. Return valid structured JSON only.

${requestedType
        ? `Every generated question MUST use this type: ${requestedType}.`
        : "Choose the most appropriate question type for each question."}

REQUIRED FORMAT:

{
  "questions": [
    {
      "questionText": "Question text?",
      "questionType": "multiple-choice",
      "options": ["Option 1", "Option 2", "Option 3"],
      "ratingScale": null
    }
  ]
}
`;

        const result = await generateAIStructuredResponse(prompt);

        if (!result || !Array.isArray(result.questions)) {
            throw new Error("QUESTRA returned an invalid question format.");
        }

        const questions = result.questions
            .filter(question =>
                question &&
                typeof question.questionText === "string" &&
                question.questionText.trim() &&
                ALLOWED_QUESTION_TYPES.includes(question.questionType)
            )
            .slice(0, safeCount)
            .map(question => {
                const type = requestedType || question.questionType;

                let options = [];

                if (
                    ["multiple-choice", "checkbox", "dropdown"]
                        .includes(type)
                ) {
                    options = Array.isArray(question.options)
                        ? question.options
                            .filter(item => typeof item === "string")
                            .map(item => item.trim())
                            .filter(Boolean)
                            .slice(0, 8)
                        : [];
                }

                if (type === "yes-no") {
                    options = ["Yes", "No"];
                }

                return {
                    questionText: question.questionText.trim(),
                    questionType: type,
                    options,
                    ratingScale: type === "rating"
                        ? { min: 1, max: 5 }
                        : null
                };
            });

        if (!questions.length) {
            throw new Error(
                "QUESTRA could not generate valid questions. Please try again."
            );
        }

        return res.status(200).json({
            success: true,
            message: "Questions generated successfully.",
            data: questions
                .map((question, index) =>
                    `${index + 1}. ${question.questionText} (${question.questionType})`
                )
                .join("\n"),
            questions
        });

    } catch (error) {
        console.error("QUESTRA suggest questions error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to generate questions."
        });
    }
};

// ==========================================
// 2. GENERATE COMPLETE SURVEY
// ==========================================

const generateSurvey = async (req, res) => {
    try {
        const { topic } = req.body;

        if (typeof topic !== "string" || !topic.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a survey topic."
            });
        }

        const prompt = `
You are QUESTRA, an expert survey architect.

Create a complete survey based on this topic:

${topic.trim()}

Include:
1. A professional survey title.
2. A short survey description.
3. 8 to 10 relevant questions.
4. Appropriate answer options.
5. Suitable question types:
   multiple-choice, checkbox, dropdown, yes-no, rating, text.

Do not publish or save the survey.
Return a clear structured result.
`;

        const result = await generateAIResponse(prompt);

        return res.status(200).json({
            success: true,
            message: "Survey generated successfully.",
            data: result
        });

    } catch (error) {
        console.error("QUESTRA Generate Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate the survey right now."
        });
    }
};

// ==========================================
// 3. IMPROVE EXISTING QUESTIONS
// ==========================================

const improveQuestions = async (req, res) => {
    try {
        const { questions } = req.body;

        if (typeof questions !== "string" || !questions.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide existing questions."
            });
        }

        const prompt = `
You are QUESTRA, a professional survey improvement assistant.

Review these existing survey questions:

${questions}

Improve them by:
1. Correcting grammar.
2. Making wording clear and concise.
3. Removing ambiguity.
4. Avoiding biased or leading language.
5. Preserving the original meaning.

Show each original question followed by its improved version.
`;

        const result = await generateAIResponse(prompt);

        return res.status(200).json({
            success: true,
            message: "Questions improved successfully.",
            data: result
        });

    } catch (error) {
        console.error("QUESTRA Improve Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to improve your questions right now."
        });
    }
};

// ==========================================
// 4. AUTOMATIC LIVE SUGGESTIONS
// ==========================================

const getLiveSuggestions = async (req, res) => {
    try {
        const {
            type,
            surveyTitle = "",
            surveyDescription = "",
            existingQuestions = [],
            currentQuestion = "",
            questionType = ""
        } = req.body;

        if (!["description", "questions", "options"].includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid suggestion type."
            });
        }

        const title = String(surveyTitle).trim().slice(0, 150);
        const description = String(surveyDescription).trim().slice(0, 1000);
        const question = String(currentQuestion).trim().slice(0, 500);

        const questions = Array.isArray(existingQuestions)
            ? existingQuestions.slice(0, 20).map(item => ({
                questionText: typeof item === "string"
                    ? item.slice(0, 500)
                    : String(item?.questionText || "").slice(0, 500),
                questionType: String(item?.questionType || "").slice(0, 40)
            }))
            : [];

        let prompt = "";

        if (type === "description") {
            if (!title) {
                return res.status(400).json({
                    success: false,
                    message: "Enter a survey title first."
                });
            }

            prompt = `
Generate exactly 3 different professional survey descriptions.

Survey title: ${title}

Each description should be 1 to 3 sentences.
Do not invent organizational facts.
Return JSON only:
{"suggestions":["Description 1","Description 2","Description 3"]}
`;
        }

        if (type === "questions") {
            if (!title && !description) {
                return res.status(400).json({
                    success: false,
                    message: "Enter a survey title or description first."
                });
            }

            prompt = `
Generate exactly 4 useful survey questions.

Title: ${title || "Not provided"}
Description: ${description || "Not provided"}
Existing questions: ${JSON.stringify(questions)}

Avoid duplicates. Use clear, unbiased language.
Return JSON only:
{"suggestions":["Question 1?","Question 2?","Question 3?","Question 4?"]}
`;
        }

        if (type === "options") {
            if (
                !["multiple-choice", "checkbox", "dropdown"]
                    .includes(questionType)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "This question type does not require answer options."
                });
            }

            if (!question) {
                return res.status(400).json({
                    success: false,
                    message: "Enter a question first."
                });
            }

            prompt = `
You are QUESTRA, an expert survey answer-option designer.

Generate exactly 4 to 6 answer options.

Survey title: ${title || "Not provided"}
Survey description: ${description || "Not provided"}
Existing questions: ${JSON.stringify(questions)}

Current question: ${question}
Question type: ${questionType}

Options must be relevant, short, balanced and non-overlapping.
Do not number them.
Return JSON only:
{"suggestions":["Option 1","Option 2","Option 3","Option 4"]}
`;
        }

        const result = await generateAIStructuredResponse(prompt);

        if (!result || !Array.isArray(result.suggestions)) {
            throw new Error("Invalid suggestion format returned by AI.");
        }

        const suggestions = result.suggestions
            .filter(item => typeof item === "string")
            .map(item => item.trim())
            .filter(Boolean)
            .slice(0, 6);

        if (!suggestions.length) {
            throw new Error("No usable suggestions returned by AI.");
        }

        return res.status(200).json({
            success: true,
            message: "Live suggestions generated successfully.",
            type,
            data: { suggestions }
        });

    } catch (error) {
        console.error("QUESTRA Live Suggestions Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate live suggestions right now."
        });
    }
};

// ==========================================
// 5. VOICE COMMAND INTERPRETER
// ==========================================

const interpretCommand = async (req, res) => {
    try {
        const {
            transcript,
            pageMode = "general",
            context = {}
        } = req.body;

        if (
            typeof transcript !== "string" ||
            !transcript.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a voice command."
            });
        }

        if (!ALLOWED_PAGES.includes(pageMode)) {
            return res.status(400).json({
                success: false,
                message: "Invalid QUESTRA page mode."
            });
        }

        const originalText = transcript.trim();
        const text = originalText
            .toLowerCase()
            .replace(/[.!?]+$/g, "")
            .trim();

        const safeContext = {
            topic: typeof context.topic === "string"
                ? context.topic.slice(0, 1000)
                : "",
            questions: Array.isArray(context.questions)
                ? context.questions
                    .filter(q =>
                        q &&
                        typeof q.questionText === "string"
                    )
                    .slice(0, 30)
                    .map(q => ({
                        questionText: q.questionText.slice(0, 500),
                        questionType: String(q.questionType || "text").slice(0, 50)
                    }))
                : []
        };

        // ----------------------------------
        // RESPONSE HELPERS
        // ----------------------------------

        const makeResponse = (
            action,
            parameters = {},
            response = ""
        ) => {
            return res.status(200).json({
                success: true,
                message: "Command interpreted successfully.",
                data: {
                    intent: "execute_action",
                    action,
                    parameters: {
                        count: parameters.count ?? null,
                        questionNumber: parameters.questionNumber ?? null,
                        questionType: parameters.questionType ?? null,
                        text: parameters.text ?? null
                    },
                    response,
                    clarification: null
                }
            });
        };

        const askClarification = message => {
            return res.status(200).json({
                success: true,
                message: "Clarification required.",
                data: {
                    intent: "clarification",
                    action: null,
                    parameters: {
                        count: null,
                        questionNumber: null,
                        questionType: null,
                        text: null
                    },
                    response: message,
                    clarification: message
                }
            });
        };

        const makeDictation = value => {
            return res.status(200).json({
                success: true,
                message: "Dictation interpreted successfully.",
                data: {
                    intent: "dictation",
                    action: "add_to_topic",
                    parameters: {
                        count: null,
                        questionNumber: null,
                        questionType: null,
                        text: value.slice(0, 2000)
                    },
                    response: "I will enter that into your topic.",
                    clarification: null
                }
            });
        };

        // ----------------------------------
        // NUMBER PARSING
        // ----------------------------------

        const numberWords = {
            first: 1,
            one: 1,
            second: 2,
            two: 2,
            third: 3,
            three: 3,
            fourth: 4,
            four: 4,
            fifth: 5,
            five: 5,
            sixth: 6,
            six: 6,
            seventh: 7,
            seven: 7,
            eighth: 8,
            eight: 8,
            ninth: 9,
            nine: 9,
            tenth: 10,
            ten: 10,
            eleventh: 11,
            eleven: 11,
            twelfth: 12,
            twelve: 12,
            last: safeContext.questions.length || null,
            final: safeContext.questions.length || null
        };

        const parseNumber = value => {
            if (!value) return null;

            const cleaned = String(value)
                .toLowerCase()
                .trim()
                .replace(/(st|nd|rd|th)$/i, "");

            if (numberWords[cleaned]) {
                return numberWords[cleaned];
            }

            if (/^\d+$/.test(cleaned)) {
                const number = Number(cleaned);

                return number >= 1 && number <= 100
                    ? number
                    : null;
            }

            return null;
        };

        const extractQuestionNumber = value => {
            const patterns = [
                /\b(?:question|number|no\.?)\s+(?:number\s+)?(first|one|second|two|third|three|fourth|four|fifth|five|sixth|six|seventh|seven|eighth|eight|ninth|nine|tenth|ten|eleventh|eleven|twelfth|twelve|last|final|\d{1,3}(?:st|nd|rd|th)?)\b/i,
                /\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\s+question\b/i
            ];

            for (const pattern of patterns) {
                const match = value.match(pattern);

                if (match) return parseNumber(match[1]);
            }

            return null;
        };

        const detectQuestionType = value => {
            const patterns = [
                {
                    type: "multiple-choice",
                    regex: /\b(multiple[\s-]?choice|mcq|single choice)\b/i
                },
                {
                    type: "checkbox",
                    regex: /\b(checkbox|check box|multiple select|select multiple)\b/i
                },
                {
                    type: "dropdown",
                    regex: /\b(dropdown|drop down|drop-down)\b/i
                },
                {
                    type: "rating",
                    regex: /\b(rating|star rating|scale question)\b/i
                },
                {
                    type: "yes-no",
                    regex: /\b(yes[\s-]?no|yes or no)\b/i
                },
                {
                    type: "text",
                    regex: /\b(short text|text answer|text question|written answer)\b/i
                }
            ];

            return patterns.find(item => item.regex.test(value))?.type || null;
        };

        // ----------------------------------
        // 1. FAST REMOVE COMMANDS
        // ----------------------------------

        const removePattern =
            /\b(remove|delete|erase|eliminate|discard|drop|clear|take out|get rid of|throw away)\b/i;

        const lastPattern =
            /\b(last|final|most recent)\s+question\b/i;

        if (
            pageMode === "suggest" &&
            removePattern.test(text) &&
            /\b(question|one|it|that)\b/i.test(text)
        ) {
            if (/\b(all|every)\s+questions?\b/i.test(text)) {
                return askClarification(
                    "Do you really want to remove all questions? Please remove them individually for safety."
                );
            }

            if (lastPattern.test(text)) {
                return makeResponse(
                    "remove_last_question",
                    {},
                    "Removing the last question."
                );
            }

            const questionNumber = extractQuestionNumber(text);

            if (questionNumber) {
                return makeResponse(
                    "remove_question",
                    { questionNumber },
                    `Removing question ${questionNumber}.`
                );
            }

            return askClarification(
                "Which question would you like me to remove? Please tell me its number or say last question."
            );
        }

        // ----------------------------------
        // 2. UNDO REMOVE
        // ----------------------------------

        if (
            pageMode === "suggest" &&
            /\b(undo|restore|bring back|recover|reinstate|reverse)\b/i.test(text)
        ) {
            return makeResponse(
                "undo_remove",
                {},
                "Restoring the last removed question."
            );
        }

        // ----------------------------------
        // 3. CHANGE QUESTION TYPE
        // ----------------------------------

        const typeChangePattern =
            /\b(change|switch|set|make|convert|update|modify)\b/i;

        const requestedType = detectQuestionType(text);

        if (
            pageMode === "suggest" &&
            requestedType &&
            typeChangePattern.test(text) &&
            /\b(question|answer type|response type)\b/i.test(text)
        ) {
            const questionNumber = extractQuestionNumber(text);

            if (!questionNumber) {
                return askClarification(
                    "Which question's answer type would you like to change?"
                );
            }

            return makeResponse(
                "change_question_type",
                {
                    questionNumber,
                    questionType: requestedType
                },
                `Changing question ${questionNumber} to ${requestedType.replace("-", " ")}.`
            );
        }

        // ----------------------------------
        // 4. EDIT QUESTION
        // ----------------------------------

        const editPattern =
            /\b(edit|rewrite|reword|revise|update|modify|replace|improve)\b/i;

        if (
            pageMode === "suggest" &&
            editPattern.test(text) &&
            /\b(question)\b/i.test(text)
        ) {
            const questionNumber = extractQuestionNumber(text);

            if (!questionNumber) {
                return askClarification(
                    "Which question would you like me to edit? You can say first question, last question, or a question number."
                );
            }

            const replacementMatch = originalText.match(
                /\b(?:to|as|with|replace it with|change it to|rewrite it as|new wording is)\s+(.+)$/i
            );

            if (!replacementMatch || !replacementMatch[1].trim()) {
                return makeResponse(
                    "edit_question",
                    { questionNumber },
                    `Opening the editor for question ${questionNumber}.`
                );
            }

            const replacementText = replacementMatch[1]
                .trim()
                .replace(/^["']|["']$/g, "");

            const replacementType = detectQuestionType(replacementText);

            if (
                replacementType &&
                replacementText.split(/\s+/).length <= 5
            ) {
                return makeResponse(
                    "change_question_type",
                    {
                        questionNumber,
                        questionType: replacementType
                    },
                    `Changing the answer type of question ${questionNumber}.`
                );
            }

            return makeResponse(
                "edit_question",
                {
                    questionNumber,
                    text: replacementText
                },
                `Updating question ${questionNumber}.`
            );
        }

        // ----------------------------------
        // 5. EXPLICIT TOPIC DICTATION
        // ----------------------------------

        const explicitTopicPattern =
            /\b(add|insert|write|put|enter|include|append|set)\b.*\b(topic|topic field|survey topic)\b/i;

        if (
            pageMode === "suggest" &&
            (
                explicitTopicPattern.test(originalText) ||
                /\b(use this as my topic|make this my topic|set this as the topic)\b/i.test(originalText)
            )
        ) {
            let dictatedText = originalText
                .replace(
                    /^(please\s+)?(add|insert|write|put|enter|include|append|set)\s+/i,
                    ""
                )
                .replace(
                    /\s+(in|into|to)\s+(the\s+)?(survey\s+)?topic(\s+field)?\.?$/i,
                    ""
                )
                .replace(
                    /\s+(as|for)\s+(my\s+)?(survey\s+)?topic\.?$/i,
                    ""
                )
                .replace(
                    /\s+(in|into)\s+the\s+topic\s+field\.?$/i,
                    ""
                )
                .trim()
                .replace(/^["']|["']$/g, "");

            if (dictatedText) {
                return makeDictation(dictatedText);
            }

            return askClarification(
                "What exact survey topic would you like me to enter?"
            );
        }

        // ----------------------------------
        // 6. GENERATE QUESTIONS
        // ----------------------------------

        if (
            pageMode === "suggest" &&
            /\b(generate|create|suggest|make|produce|come up with)\b/i.test(text) &&
            /\bquestions?\b/i.test(text)
        ) {
            const countMatch = text.match(
                /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+questions?\b/i
            );

            const count = countMatch
                ? parseNumber(countMatch[1])
                : 8;

            const questionType = detectQuestionType(text);

            return makeResponse(
                "generate_questions",
                {
                    count: clamp(count, 1, 15, 8),
                    questionType
                },
                `Generating ${count} questions.`
            );
        }

        // ----------------------------------
        // 7. READ / COUNT ACTION FALLBACKS
        // ----------------------------------

        if (
            pageMode === "suggest" &&
            /\b(count|how many|number of)\b/i.test(text) &&
            /\bquestions?\b/i.test(text)
        ) {
            return makeResponse(
                "count_questions",
                {},
                "Counting your questions."
            );
        }

        if (
            pageMode === "suggest" &&
            /\b(read|list|show)\b/i.test(text) &&
            /\b(all|every)\s+questions?\b/i.test(text)
        ) {
            return makeResponse(
                "read_questions",
                {},
                "Reading all questions."
            );
        }

        // ----------------------------------
        // 8. GEMINI INTERPRETATION
        // ----------------------------------

        const prompt = `
You are QUESTRA, an intelligent conversational survey assistant.

CURRENT PAGE:
${pageMode}

CURRENT SURVEY CONTEXT:
${JSON.stringify(safeContext)}

USER'S EXACT SPOKEN MESSAGE:
${originalText}

Classify the intention into exactly one:
- conversation
- dictation
- execute_action
- clarification

SUPPORTED ACTIONS:
- generate_questions
- remove_question
- remove_last_question
- undo_remove
- change_question_type
- edit_question
- shorten_question
- rewrite_question
- add_to_topic
- remove_suggestion
- read_questions
- read_question
- read_answer_options
- count_questions

VALID QUESTION TYPES:
- text
- multiple-choice
- checkbox
- dropdown
- rating
- yes-no

RULES:
1. Greetings and ordinary conversation are conversation.
2. "Can you hear me?" is conversation.
3. Dictation requires explicit instruction to enter text into a field.
4. Never invent question numbers or replacement text.
5. Understand first question and last question using the supplied context.
6. If a question number is missing, ask for clarification.
7. For editing, use edit_question and parameters.text when replacement wording is provided.
8. For answer type changes, use change_question_type.
9. For reading a single question, use read_question.
10. For reading answer options, use read_answer_options.
11. For reading every question, use read_questions.
12. For undo, use undo_remove.
13. For generation, extract count and type.
14. Use a short natural response.
15. Return valid JSON only.

JSON FORMAT:
{
  "intent": "conversation",
  "action": null,
  "parameters": {
    "count": null,
    "questionNumber": null,
    "questionType": null,
    "text": null
  },
  "response": "Short response.",
  "clarification": null
}
`;

        const result = await generateAIStructuredResponse(prompt);

        const allowedIntents = [
            "conversation",
            "dictation",
            "execute_action",
            "clarification"
        ];

        const allowedActions = [
            "generate_questions",
            "remove_question",
            "remove_last_question",
            "undo_remove",
            "change_question_type",
            "edit_question",
            "shorten_question",
            "rewrite_question",
            "add_to_topic",
            "remove_suggestion",
            "read_questions",
            "read_question",
            "read_answer_options",
            "count_questions"
        ];

        if (!result || !allowedIntents.includes(result.intent)) {
            throw new Error("QUESTRA returned an invalid command interpretation.");
        }

        const parameters = result.parameters || {};

        const safeResult = {
            intent: result.intent,

            action: allowedActions.includes(result.action)
                ? result.action
                : null,

            parameters: {
                count: Number.isInteger(parameters.count) &&
                    parameters.count >= 1 &&
                    parameters.count <= 15
                    ? parameters.count
                    : null,

                questionNumber: Number.isInteger(parameters.questionNumber) &&
                    parameters.questionNumber >= 1 &&
                    parameters.questionNumber <= 100
                    ? parameters.questionNumber
                    : null,

                questionType: ALLOWED_QUESTION_TYPES.includes(parameters.questionType)
                    ? parameters.questionType
                    : null,

                text: typeof parameters.text === "string"
                    ? parameters.text.trim().slice(0, 2000)
                    : null
            },

            response: typeof result.response === "string"
                ? result.response.slice(0, 500)
                : "I understood your request.",

            clarification: typeof result.clarification === "string"
                ? result.clarification.slice(0, 300)
                : null
        };

        // ----------------------------------
        // VALIDATION
        // ----------------------------------

        if (
            safeResult.intent === "execute_action" &&
            !safeResult.action
        ) {
            safeResult.intent = "clarification";
            safeResult.clarification =
                "Could you explain which action you want me to perform?";
        }

        if (
            safeResult.intent === "execute_action" &&
            [
                "remove_question",
                "change_question_type",
                "edit_question",
                "shorten_question",
                "rewrite_question",
                "read_question",
                "read_answer_options"
            ].includes(safeResult.action) &&
            !safeResult.parameters.questionNumber
        ) {
            safeResult.intent = "clarification";
            safeResult.action = null;
            safeResult.clarification =
                "Which question are you referring to?";
        }

        if (
            safeResult.intent === "execute_action" &&
            safeResult.action === "change_question_type" &&
            !safeResult.parameters.questionType
        ) {
            safeResult.intent = "clarification";
            safeResult.action = null;
            safeResult.clarification =
                "Which answer type would you like to use?";
        }

        if (
            safeResult.intent === "execute_action" &&
            [
                "edit_question",
                "shorten_question",
                "rewrite_question"
            ].includes(safeResult.action) &&
            !safeResult.parameters.text
        ) {
            safeResult.intent = "clarification";
            safeResult.action = null;
            safeResult.clarification =
                "What should the new question wording be?";
        }

        if (
            safeResult.intent === "dictation" &&
            (
                safeResult.action !== "add_to_topic" ||
                !safeResult.parameters.text
            )
        ) {
            safeResult.intent = "clarification";
            safeResult.action = null;
            safeResult.clarification =
                "What exact text would you like me to insert?";
        }

        return res.status(200).json({
            success: true,
            message: "Command interpreted successfully.",
            data: safeResult
        });

    } catch (error) {
        console.error("QUESTRA command interpretation error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to understand your command."
        });
    }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
    suggestQuestions,
    generateSurvey,
    improveQuestions,
    getLiveSuggestions,
    interpretCommand
};