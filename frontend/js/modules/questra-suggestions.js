
document.addEventListener("DOMContentLoaded", () => {
    const input = document.getElementById("questra-topic");
    const submit = document.getElementById("questra-submit");
    const result = document.getElementById("questra-result");
    const status = document.getElementById("questra-result-status");

    if (!input || !submit || !result) return;

    let questions = [];
    let removedQuestions = [];
    let isGenerating = false;
    let actionInProgress = false;

    const API_BASE_URL =
        window.API_BASE_URL || "https://formora-backend-f231b.containers.snapdeploy.app/api";

    const API_URL = `${API_BASE_URL}/questra/suggest`;

    const questionTypes = {
        "text": "Short Text",
        "multiple-choice": "Multiple Choice",
        "checkbox": "Checkbox",
        "dropdown": "Dropdown",
        "rating": "Rating",
        "yes-no": "Yes / No"
    };

    // =========================================
    // GENERAL HELPERS
    // =========================================

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;

        return element;
    }

    function createButton(text, className, action) {
        const button = createElement("button", className, text);
        button.type = "button";
        button.addEventListener("click", action);
        return button;
    }

    function setStatus(message) {
        if (status) status.textContent = message;
    }

    function speakCommandResponse(message) {
        setStatus(message);
        window.questraSpeak?.(message);
    }

    function getToken() {
        return localStorage.getItem("formora_token");
    }

    function getOptionsForType(type, currentOptions = []) {
        if (["multiple-choice", "checkbox", "dropdown"].includes(type)) {
            return currentOptions.length >= 2
                ? currentOptions
                : ["Option 1", "Option 2", "Option 3"];
        }

        if (type === "yes-no") return ["Yes", "No"];

        return [];
    }

    function getQuestionByNumber(number) {
        if (!Number.isInteger(number) || number < 1) return null;
        return questions[number - 1] || null;
    }

    function getQuestionNumber(parameters = {}) {
        const value =
            parameters.questionNumber ??
            parameters.question_number ??
            parameters.number ??
            parameters.questionIndex ??
            parameters.question_index;

        if (value !== undefined && value !== null) {
            const number = Number(value);

            if (Number.isInteger(number) && number >= 1) {
                return number;
            }
        }

        if (parameters.index !== undefined) {
            const index = Number(parameters.index);

            if (Number.isInteger(index) && index >= 0) {
                return index + 1;
            }
        }

        return null;
    }

    function getQuestionType(parameters = {}) {
        const value = String(
            parameters.questionType ||
            parameters.question_type ||
            parameters.newType ||
            parameters.new_type ||
            parameters.type ||
            ""
        ).toLowerCase().trim();

        const aliases = {
            "short text": "text",
            "text answer": "text",
            "mcq": "multiple-choice",
            "multiple choice": "multiple-choice",
            "check box": "checkbox",
            "drop down": "dropdown",
            "yes/no": "yes-no",
            "yes or no": "yes-no"
        };

        const normalized = aliases[value] || value;

        return Object.hasOwn(questionTypes, normalized)
            ? normalized
            : null;
    }

    // =========================================
    // RENDER QUESTIONS
    // =========================================

    function renderQuestions() {
        result.replaceChildren();

        if (!questions.length) {
            result.appendChild(
                createElement(
                    "p",
                    "questra-empty-message",
                    "No questions available. Generate questions to get started."
                )
            );

            renderActions();
            return;
        }

        result.appendChild(
            createElement(
                "div",
                "questra-questions-heading",
                "QUESTRA Suggested Questions"
            )
        );

        questions.forEach((question, index) => {
            const card = createElement("article", "questra-question-item");
            card.dataset.questionId = question.id;

            const header = createElement("div", "questra-question-card-header");

            header.appendChild(
                createElement(
                    "span",
                    "questra-question-number",
                    `Question ${index + 1}`
                )
            );

            const typeSelect = createElement("select", "questra-question-type");

            Object.entries(questionTypes).forEach(([value, label]) => {
                const option = createElement("option", "", label);
                option.value = value;
                option.selected = question.questionType === value;
                typeSelect.appendChild(option);
            });

            typeSelect.setAttribute(
                "aria-label",
                `Answer type for question ${index + 1}`
            );

            typeSelect.disabled = Boolean(question.loadingOptions);

            typeSelect.addEventListener("change", async () => {
                await updateQuestionTypeWithAI(
                    question,
                    typeSelect.value
                );
            });

            header.appendChild(typeSelect);
            card.appendChild(header);

            card.appendChild(
                createElement(
                    "p",
                    "questra-question-text",
                    question.questionText
                )
            );

            if (
                ["multiple-choice", "checkbox", "dropdown"]
                    .includes(question.questionType)
            ) {
                const optionsContainer = createElement(
                    "div",
                    "questra-question-options"
                );

                optionsContainer.appendChild(
                    createElement("strong", "", "Answer Options")
                );

                if (question.loadingOptions) {
                    optionsContainer.appendChild(
                        createElement(
                            "p",
                            "questra-options-loading",
                            "QUESTRA is generating answer options..."
                        )
                    );
                } else if (question.optionsError) {
                    optionsContainer.appendChild(
                        createElement(
                            "p",
                            "questra-options-error",
                            "Could not generate answer options."
                        )
                    );

                    optionsContainer.appendChild(
                        createButton(
                            "Try Again",
                            "questra-retry-options",
                            () => updateQuestionTypeWithAI(
                                question,
                                question.questionType
                            )
                        )
                    );
                } else {
                    (question.options || []).forEach(optionText => {
                        optionsContainer.appendChild(
                            createElement(
                                "div",
                                "questra-question-option",
                                optionText
                            )
                        );
                    });

                    optionsContainer.appendChild(
                        createButton(
                            "Edit Options",
                            "questra-action-button questra-edit-options",
                            () => editOptions(question.id)
                        )
                    );
                }

                card.appendChild(optionsContainer);
            }

            if (question.questionType === "rating") {
                card.appendChild(
                    createElement(
                        "p",
                        "questra-rating-info",
                        "Rating scale: 1 to 5"
                    )
                );
            }

            if (question.questionType === "yes-no") {
                card.appendChild(
                    createElement(
                        "p",
                        "questra-rating-info",
                        "Answer options: Yes / No"
                    )
                );
            }

            if (question.editing) {
                const editor = createElement(
                    "textarea",
                    "questra-question-editor"
                );

                editor.value = question.questionText;
                editor.rows = 3;

                const saveButton = createButton(
                    "Save",
                    "questra-action-button questra-save-button",
                    () => {
                        const newText = editor.value.trim();

                        if (!newText) {
                            setStatus("Question cannot be empty.");
                            return;
                        }

                        question.questionText = newText;
                        question.editing = false;

                        renderQuestions();
                        setStatus("Question updated successfully.");
                    }
                );

                const cancelButton = createButton(
                    "Cancel",
                    "questra-action-button questra-cancel-button",
                    () => {
                        question.editing = false;
                        renderQuestions();
                    }
                );

                card.append(editor, saveButton, cancelButton);
            }

            const actions = createElement(
                "div",
                "questra-question-actions"
            );

            actions.appendChild(
                createButton(
                    "Edit Question",
                    "questra-action-button questra-edit-button",
                    () => {
                        question.editing = true;
                        renderQuestions();
                    }
                )
            );

            actions.appendChild(
                createButton(
                    "Remove",
                    "questra-action-button questra-remove-button",
                    () => removeQuestion(question.id)
                )
            );

            card.appendChild(actions);
            result.appendChild(card);
        });

        renderActions();
    }

    function renderActions() {
        const oldActions = result.querySelector(
            ".questra-collection-actions"
        );

        if (oldActions) oldActions.remove();

        const actions = createElement(
            "div",
            "questra-collection-actions"
        );

        actions.appendChild(
            createButton(
                "Generate More Questions",
                "questra-action-button questra-generate-more",
                () => generateQuestions(5)
            )
        );

        if (removedQuestions.length) {
            actions.appendChild(
                createButton(
                    "Undo Last Remove",
                    "questra-action-button questra-undo-remove",
                    undoRemove
                )
            );
        }

        result.appendChild(actions);
    }

    // =========================================
    // REMOVE AND RESTORE
    // =========================================

    function removeQuestion(id) {
        const index = questions.findIndex(q => q.id === id);

        if (index === -1) return false;

        const removed = questions.splice(index, 1)[0];

        removedQuestions.push({
            question: removed,
            index
        });

        renderQuestions();
        setStatus("Question removed. You can undo this action.");

        return true;
    }

    function undoRemove() {
        const lastRemoved = removedQuestions.pop();

        if (!lastRemoved) return false;

        questions.splice(
            Math.min(lastRemoved.index, questions.length),
            0,
            lastRemoved.question
        );

        renderQuestions();
        setStatus("Removed question restored.");

        return true;
    }

    // =========================================
    // EDIT ANSWER OPTIONS
    // =========================================

    function editOptions(id) {
        const question = questions.find(q => q.id === id);

        if (!question) return;

        const current = (question.options || []).join("\n");

        const updated = window.prompt(
            "Enter one answer option per line:",
            current
        );

        if (updated === null) return;

        const options = updated
            .split("\n")
            .map(option => option.trim())
            .filter(Boolean);

        if (options.length < 2) {
            setStatus("Please provide at least two answer options.");
            return;
        }

        question.options = options;
        renderQuestions();

        setStatus("Answer options updated.");
    }

    // =========================================
    // GENERATE AI ANSWER OPTIONS
    // =========================================

    async function generateAnswerOptions(question) {
        const token = getToken();

        if (!token) {
            throw new Error("Please log in again.");
        }

        const response = await fetch(
            `${API_BASE_URL}/questra/live-suggestions`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    type: "options",
                    surveyTitle: input.value.trim(),
                    surveyDescription: "",
                    existingQuestions: questions
                        .filter(q => q.id !== question.id)
                        .map(q => ({
                            questionText: q.questionText,
                            questionType: q.questionType
                        })),
                    currentQuestion: question.questionText,
                    questionType: question.questionType
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to generate answer options."
            );
        }

        const suggestions = data.data?.suggestions;

        if (!Array.isArray(suggestions) || suggestions.length < 2) {
            throw new Error(
                "QUESTRA could not generate enough answer options."
            );
        }

        return suggestions
            .filter(option => typeof option === "string")
            .map(option => option.trim())
            .filter(Boolean)
            .slice(0, 8);
    }

    // =========================================
    // CHANGE QUESTION TYPE
    // =========================================

    async function updateQuestionTypeWithAI(
        question,
        newType,
        announce = true
    ) {
        if (!question || !Object.hasOwn(questionTypes, newType)) {
            return false;
        }

        question.questionType = newType;
        question.options = [];
        question.ratingScale = null;
        question.loadingOptions = false;
        question.optionsError = false;

        if (newType === "yes-no") {
            question.options = ["Yes", "No"];
            renderQuestions();

            if (announce) {
                speakCommandResponse(
                    "The answer type has been changed to Yes or No."
                );
            }

            return true;
        }

        if (newType === "rating") {
            question.ratingScale = { min: 1, max: 5 };
            renderQuestions();

            if (announce) {
                speakCommandResponse(
                    "The answer type has been changed to Rating."
                );
            }

            return true;
        }

        if (newType === "text") {
            renderQuestions();

            if (announce) {
                speakCommandResponse(
                    "The answer type has been changed to Short Text."
                );
            }

            return true;
        }

        if (
            !["multiple-choice", "checkbox", "dropdown"].includes(newType)
        ) {
            renderQuestions();
            return true;
        }

        question.loadingOptions = true;
        renderQuestions();

        try {
            const options = await generateAnswerOptions(question);

            question.options = options;
            question.optionsError = false;

            renderQuestions();

            if (announce) {
                speakCommandResponse(
                    `The answer type is now ${questionTypes[newType]}. I also generated ${options.length} relevant answer options.`
                );
            }

            return true;

        } catch (error) {
            console.error("QUESTRA answer options error:", error);

            question.options = [];
            question.optionsError = true;

            renderQuestions();

            if (announce) {
                speakCommandResponse(
                    `The answer type was changed to ${questionTypes[newType]}, but I could not generate answer options. You can use the Try Again button.`
                );
            }

            return false;

        } finally {
            question.loadingOptions = false;
            renderQuestions();
        }
    }

    // =========================================
    // GENERATE QUESTIONS
    // =========================================

    async function generateQuestions(count = 8, questionType = null) {
        if (isGenerating) {
            setStatus("QUESTRA is already generating questions.");
            return false;
        }

        const topic = input.value.trim();

        if (!topic) {
            setStatus("Please describe your survey topic first.");
            input.focus();
            return false;
        }

        const token = getToken();

        if (!token) {
            setStatus("Your session has expired. Please log in again.");
            return false;
        }

        const safeCount = Math.min(
            Math.max(Number(count) || 8, 1),
            15
        );

        isGenerating = true;
        submit.disabled = true;
        submit.textContent = "Generating...";

        setStatus("QUESTRA is preparing your questions...");

        try {
            const existingQuestions = questions.map(
                q => q.questionText
            );

            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    topic,
                    count: safeCount,
                    questionType,
                    existingQuestions
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to generate questions."
                );
            }

            if (!Array.isArray(data.questions)) {
                throw new Error(
                    "The server did not return structured questions."
                );
            }

            const newQuestions = data.questions.map((question, index) => ({
                id: `${Date.now()}-${Math.random().toString(36).slice(2)}-${index}`,
                questionText: question.questionText,
                questionType: question.questionType,
                options: Array.isArray(question.options)
                    ? question.options
                    : [],
                ratingScale: question.ratingScale || null,
                editing: false,
                loadingOptions: false,
                optionsError: false
            }));

            questions.push(...newQuestions);

            renderQuestions();

            setStatus(
                `${newQuestions.length} questions generated successfully.`
            );

            window.questraSpeak?.(
                `${newQuestions.length} questions are ready.`
            );

            return true;

        } catch (error) {
            console.error(
                "QUESTRA question generation error:",
                error
            );

            setStatus(error.message || "Something went wrong.");
            window.questraSpeak?.(
                error.message || "I could not generate the questions."
            );

            return false;

        } finally {
            isGenerating = false;
            submit.disabled = false;
            submit.innerHTML =
                '<i class="bi bi-stars"></i> Suggest Questions';
        }
    }

    submit.addEventListener("click", () => {
        generateQuestions(8);
    });

    renderQuestions();

    // =========================================
    // LOCAL VOICE COMMAND HELPERS
    // =========================================

    function getCommandNumber(value) {
        const numbers = {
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
            ten: 10
        };

        const normalized = String(value).toLowerCase().trim();

        if (/^\d+$/.test(normalized)) {
            return Number(normalized);
        }

        return numbers[normalized] || null;
    }

    function findQuestionNumber(transcript) {
        const match = transcript.match(
            /\b(?:question|number)\s+(?:number\s+)?(\d+|first|one|second|two|third|three|fourth|four|fifth|five|sixth|six|seventh|seven|eighth|eight|ninth|nine|tenth|ten)\b/i
        );

        if (match) return getCommandNumber(match[1]);

        const ordinal = transcript.match(
            /\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\s+question\b/i
        );

        return ordinal ? getCommandNumber(ordinal[1]) : null;
    }

    function normalizeQuestionType(transcript) {
        const text = transcript.toLowerCase();

        if (/\b(multiple[\s-]?choice|mcq|single choice)\b/.test(text)) {
            return "multiple-choice";
        }

        if (/\b(checkbox|check box|select multiple)\b/.test(text)) {
            return "checkbox";
        }

        if (/\b(dropdown|drop down|drop-down)\b/.test(text)) {
            return "dropdown";
        }

        if (/\b(rating|star rating|scale question)\b/.test(text)) {
            return "rating";
        }

        if (/\b(yes[\s-]?no|yes or no)\b/.test(text)) {
            return "yes-no";
        }

        if (/\b(short text|text answer|text question)\b/.test(text)) {
            return "text";
        }

        return null;
    }

    // =========================================
    // DIRECT VOICE COMMANDS
    // =========================================

    function handleQuestraVoiceCommand(event) {
        const transcript = event.detail?.transcript;

        if (!transcript || event.detail?.pageMode !== "suggest") {
            return;
        }

        const command = transcript.toLowerCase().trim();

        if (
            /\b(help|what can you do|available commands)\b/.test(command)
        ) {
            event.preventDefault();

            speakCommandResponse(
                "You can generate questions, remove or restore questions, change answer types, edit questions, read questions, and count them."
            );

            return;
        }

        // Generate more questions.
        const generateMatch = command.match(
            /\b(?:generate|create|suggest|make|produce)\s+(?:(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+)?(?:more\s+)?questions?\b/
        );

        if (generateMatch) {
            event.preventDefault();

            const count = generateMatch[1]
                ? getCommandNumber(generateMatch[1])
                : 5;

            if (!count || count < 1 || count > 15) {
                speakCommandResponse(
                    "Please specify a number between one and fifteen."
                );
                return;
            }

            generateQuestions(count);
            return;
        }

        // Restore last removed question.
        if (
            /\b(undo|restore|bring back)\b/.test(command) &&
            /\b(remove|delete|question|last)\b/.test(command)
        ) {
            event.preventDefault();

            if (undoRemove()) {
                speakCommandResponse(
                    "The last removed question has been restored."
                );
            } else {
                speakCommandResponse(
                    "There is no removed question to restore."
                );
            }

            return;
        }

        // Remove last question.
        if (
            /\b(remove|delete|erase|get rid of|discard|eliminate)\b/.test(command) &&
            /\b(last|final)\s+question\b/.test(command)
        ) {
            event.preventDefault();

            if (!questions.length) {
                speakCommandResponse("There are no questions to remove.");
                return;
            }

            removeQuestion(questions[questions.length - 1].id);
            speakCommandResponse("The last question has been removed.");

            return;
        }

        // Remove numbered question.
        if (
            /\b(remove|delete|erase|eliminate|discard|drop|clear|get rid of|take out)\b/.test(command) &&
            /\b(question|one|it|that)\b/.test(command)
        ) {
            const number = findQuestionNumber(command);

            if (number !== null) {
                event.preventDefault();

                const question = getQuestionByNumber(number);

                if (!question) {
                    speakCommandResponse(
                        `Question ${number} does not exist.`
                    );
                    return;
                }

                removeQuestion(question.id);

                speakCommandResponse(
                    `Question ${number} has been removed.`
                );

                return;
            }
        }

        // Change answer type.
        if (
            /\b(change|switch|set|make|convert|update|modify)\b/.test(command) &&
            /\b(type|multiple choice|checkbox|dropdown|rating|yes or no|short text)\b/.test(command)
        ) {
            const number = findQuestionNumber(command);
            const newType = normalizeQuestionType(command);

            if (number !== null && newType) {
                event.preventDefault();

                const question = getQuestionByNumber(number);

                if (!question) {
                    speakCommandResponse(
                        `Question ${number} does not exist.`
                    );
                    return;
                }

                updateQuestionTypeWithAI(question, newType);
                return;
            }
        }

        // Read questions.
        if (
            /\b(read|list|show)\b/.test(command) &&
            /\bquestions?\b/.test(command)
        ) {
            event.preventDefault();

            if (!questions.length) {
                speakCommandResponse("There are currently no questions.");
                return;
            }

            const list = questions
                .map((question, index) =>
                    `Question ${index + 1}: ${question.questionText}`
                )
                .join(". ");

            speakCommandResponse(list);
            return;
        }

        // Count questions.
        if (
            /\b(how many|count|number of)\b/.test(command) &&
            /\bquestions?\b/.test(command)
        ) {
            event.preventDefault();

            speakCommandResponse(
                `You currently have ${questions.length} questions.`
            );
        }
    }

    // =========================================
    // GEMINI ACTION EVENT HANDLER
    // =========================================

    function getAIActionDetails(event) {
        const detail = event.detail || {};
        const data = detail.data || detail.result || detail;

        return {
            action: data.action || detail.action,
            parameters: data.parameters || detail.parameters || {},
            response: data.response || detail.response || ""
        };
    }

    async function executeAIAction(action, parameters = {}) {
        const number = getQuestionNumber(parameters);

        // Remove a specific question.
        if (action === "remove_question") {
            if (number === null) {
                speakCommandResponse(
                    "Please tell me which question number to remove."
                );
                return;
            }

            const question = getQuestionByNumber(number);

            if (!question) {
                speakCommandResponse(
                    `Question ${number} does not exist.`
                );
                return;
            }

            removeQuestion(question.id);

            speakCommandResponse(
                `Question ${number} has been removed successfully.`
            );

            return;
        }

        // Remove last question.
        if (action === "remove_last_question") {
            if (!questions.length) {
                speakCommandResponse(
                    "There are no questions to remove."
                );
                return;
            }

            removeQuestion(questions[questions.length - 1].id);

            speakCommandResponse(
                "The last question has been removed successfully."
            );

            return;
        }

        // Undo last removal.
        if (action === "undo_remove") {
            if (undoRemove()) {
                speakCommandResponse(
                    "The last removed question has been restored."
                );
            } else {
                speakCommandResponse(
                    "There is no removed question to restore."
                );
            }

            return;
        }

        // Change question type.
        if (action === "change_question_type") {
            const type = getQuestionType(parameters);

            if (number === null || !type) {
                speakCommandResponse(
                    "Please specify the question number and answer type."
                );
                return;
            }

            const question = getQuestionByNumber(number);

            if (!question) {
                speakCommandResponse(
                    `Question ${number} does not exist.`
                );
                return;
            }

            await updateQuestionTypeWithAI(
                question,
                type,
                true
            );

            return;
        }

        // Edit question text.
        if (
            ["edit_question", "rewrite_question", "shorten_question"]
                .includes(action)
        ) {
            if (number === null) {
                speakCommandResponse(
                    "Please specify which question you want to edit."
                );
                return;
            }

            const question = getQuestionByNumber(number);

            if (!question) {
                speakCommandResponse(
                    `Question ${number} does not exist.`
                );
                return;
            }

            const newText = String(
                parameters.text ||
                parameters.newText ||
                parameters.new_text ||
                ""
            ).trim();

            if (!newText) {
                speakCommandResponse(
                    "Please tell me the new wording for the question."
                );
                return;
            }

            question.questionText = newText;
            question.editing = false;

            renderQuestions();

            speakCommandResponse(
                `Question ${number} has been updated successfully.`
            );

            return;
        }

        // Generate questions.
        if (action === "generate_questions") {
            const count = Number(parameters.count || 5);

            if (!Number.isInteger(count) || count < 1 || count > 15) {
                speakCommandResponse(
                    "Please request between one and fifteen questions."
                );
                return;
            }

            const requestedType = getQuestionType(parameters);

            if (parameters.questionType && !requestedType) {
                speakCommandResponse(
                    "I could not identify that question type."
                );
                return;
            }

            await generateQuestions(count, requestedType);
            return;
        }

        // Read questions.
        if (action === "read_questions") {
            if (!questions.length) {
                speakCommandResponse(
                    "There are currently no questions."
                );
                return;
            }

            const list = questions
                .map((q, index) =>
                    `Question ${index + 1}: ${q.questionText}`
                )
                .join(". ");

            speakCommandResponse(list);
            return;
        }

        // Count questions.
        if (action === "count_questions") {
            speakCommandResponse(
                `You currently have ${questions.length} questions.`
            );
            return;
        }

        // Unsupported action.
        speakCommandResponse(
            "I understood your request, but that action is not supported on this page yet."
        );
    }

    function handleQuestraAIAction(event) {
        const { action, parameters } = getAIActionDetails(event);

        if (!action) return;

        const supportedActions = [
            "remove_question",
            "remove_last_question",
            "undo_remove",
            "change_question_type",
            "edit_question",
            "rewrite_question",
            "shorten_question",
            "generate_questions",
            "read_questions",
            "count_questions"
        ];

        if (!supportedActions.includes(action)) return;

        // IMPORTANT:
        // This must happen synchronously before the async action starts.
        event.preventDefault();

        if (actionInProgress) {
            speakCommandResponse(
                "Please wait. I am still completing your previous action."
            );
            return;
        }

        actionInProgress = true;

        executeAIAction(action, parameters)
            .catch(error => {
                console.error("QUESTRA action error:", error);

                speakCommandResponse(
                    "I could not complete that action. Please try again."
                );
            })
            .finally(() => {
                actionInProgress = false;
            });
    }

    // =========================================
    // REGISTER VOICE EVENTS
    // =========================================

    window.addEventListener(
        "questra-voice-command",
        handleQuestraVoiceCommand
    );

    window.addEventListener(
        "questra-ai-action",
        handleQuestraAIAction
    );
    
});
