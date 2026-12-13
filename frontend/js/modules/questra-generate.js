
/* =========================================
   QUESTRA — COMPLETE SURVEY GENERATOR
   AI RESPONSE PARSING + FRONTEND RENDERING
   EDIT + REMOVE + DRAFT + PUBLISH
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const input = document.getElementById("questra-topic");
    const submit = document.getElementById("questra-submit");
    const result = document.getElementById("questra-result");
    const status = document.getElementById("questra-result-status");

    if (!input || !submit || !result) return;

    // Keep existing backend configuration and API endpoints.
    const API = (window.API_BASE_URL || "https://formora-backend-f231b.containers.snapdeploy.app/api").replace(/\/$/, "");

    let survey = null;
    let saving = false;

    const token = () => localStorage.getItem("formora_token");

    function element(tag, className = "", text = "") {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined && text !== null) {
            el.textContent = text;
        }
        return el;
    }

    function normalizeType(type) {
        const value = String(type || "").toLowerCase();

        if (value.includes("multiple") || value.includes("radio")) return "multiple-choice";
        if (value.includes("checkbox")) return "checkbox";
        if (value.includes("dropdown") || value.includes("select")) return "dropdown";
        if (value.includes("rating") || value.includes("scale")) return "rating";
        if (value.includes("yes") || value.includes("no") || value.includes("boolean")) return "yes-no";
        if (value.includes("text") || value.includes("open") || value.includes("paragraph")) return "text";

        return "text";
    }

    function normalizeQuestion(q) {
        if (typeof q === "string") {
            return {
                questionText: q.trim(),
                questionType: "text",
                options: [],
                required: false
            };
        }

        if (!q || typeof q !== "object") return null;

        const questionText =
            q.questionText ||
            q.question ||
            q.text ||
            q.prompt ||
            q.label ||
            q.title ||
            "";

        if (!String(questionText).trim()) return null;

        let options =
            q.options ||
            q.choices ||
            q.answerOptions ||
            q.answers ||
            [];

        if (typeof options === "string") {
            options = options.split(/\r?\n|[|;]/);
        }

        if (!Array.isArray(options)) options = [];

        options = options.map(option => {
            if (typeof option === "object" && option !== null) {
                return String(
                    option.text || option.label || option.value || ""
                ).trim();
            }
            return String(option).trim();
        }).filter(Boolean);

        return {
            questionText: String(questionText).trim(),
            questionType: normalizeType(
                q.questionType || q.type || q.answerType || "text"
            ),
            options,
            required: Boolean(q.required || q.isRequired)
        };
    }

    // Extract survey data from different AI/backend response structures.
    function extractStructuredSurvey(raw, depth = 0) {
        if (!raw || depth > 6) return null;

        if (typeof raw === "string") {
            const text = raw.trim();

            try {
                return extractStructuredSurvey(JSON.parse(text), depth + 1);
            } catch (_) {
                return null;
            }
        }

        if (Array.isArray(raw)) {
            const questions = raw.map(normalizeQuestion).filter(Boolean);

            return questions.length
                ? {
                    title: "Generated Survey",
                    description: "",
                    questions
                }
                : null;
        }

        if (typeof raw !== "object") return null;

        const questionArray =
            raw.questions ||
            raw.surveyQuestions ||
            raw.items;

        if (Array.isArray(questionArray)) {
            return {
                title: raw.title || raw.surveyTitle || "Generated Survey",
                description: raw.description || raw.surveyDescription || "",
                questions: questionArray.map(normalizeQuestion).filter(Boolean)
            };
        }

        const possibleKeys = [
            "data",
            "result",
            "survey",
            "generatedSurvey",
            "response",
            "output",
            "content",
            "text"
        ];

        for (const key of possibleKeys) {
            if (raw[key] !== undefined && raw[key] !== raw) {
                const found = extractStructuredSurvey(raw[key], depth + 1);
                if (found && found.questions.length) return found;
            }
        }

        return null;
    }

    // Fallback parser for ordinary AI-generated text.
    function parseTextSurvey(raw) {
        const parsed = {
            title: "Generated Survey",
            description: "",
            questions: []
        };

        const text = String(raw || "")
            .replace(/```(?:json|text)?/gi, "")
            .replace(/```/g, "")
            .replace(/\r/g, "");

        const lines = text.split("\n");

        let current = null;
        let section = "";

        for (const original of lines) {
            const line = original.trim();

            if (!line) continue;

            const clean = line
                .replace(/^#{1,6}\s*/, "")
                .replace(/\*\*/g, "")
                .trim();

            if (/^(survey\s+title|title)\s*:/i.test(clean)) {
                parsed.title = clean.replace(
                    /^(survey\s+title|title)\s*:/i, ""
                ).trim();
                continue;
            }

            if (/^(survey\s+description|description|purpose)\s*:/i.test(clean)) {
                parsed.description = clean.replace(
                    /^(survey\s+description|description|purpose)\s*:/i, ""
                ).trim();
                section = "description";
                continue;
            }

            const questionMatch =
                clean.match(/^(?:question\s*)?#?\s*\d+\s*[.):\-]\s*(.+)$/i) ||
                clean.match(/^(?:question|q)\s*#?\s*\d+\s*[:.)\-]\s*(.+)$/i) ||
                clean.match(/^question\s*:\s*(.+)$/i);

            if (questionMatch) {
                current = {
                    questionText: questionMatch[1].trim(),
                    questionType: "text",
                    options: [],
                    required: false
                };

                parsed.questions.push(current);
                section = "question";
                continue;
            }

            if (current && /^(?:question\s*)?(?:type|answer type)\s*:/i.test(clean)) {
                current.questionType = normalizeType(
                    clean.replace(/^(?:question\s*)?(?:type|answer type)\s*:/i, "")
                );
                section = "type";
                continue;
            }

            if (current && /^(options|choices|answer options)\s*:/i.test(clean)) {
                const value = clean.replace(
                    /^(options|choices|answer options)\s*:/i, ""
                ).trim();

                if (value) {
                    current.options.push(
                        ...value.split(/\s*(?:\||;)\s*/).filter(Boolean)
                    );
                }

                section = "options";
                continue;
            }

            if (current && /^required\s*:/i.test(clean)) {
                current.required = /yes|true|required/i.test(clean);
                continue;
            }

            const bullet = clean.match(/^(?:[-*•]|\(?[A-Z]\)?[.):])\s+(.+)$/);

            if (current && bullet) {
                current.options.push(bullet[1].trim());
                section = "options";
                continue;
            }

            if (current && section === "options") {
                current.options.push(clean);
            } else if (current && section === "question") {
                current.questionText += " " + clean;
            } else if (section === "description") {
                parsed.description += " " + clean;
            } else if (!parsed.description && !parsed.questions.length) {
                parsed.description = clean;
            }
        }

        parsed.questions = parsed.questions
            .map(q => ({
                ...q,
                options: [...new Set(q.options.map(x => x.trim()).filter(Boolean))]
            }))
            .filter(q => q.questionText.trim());

        return parsed;
    }

    function parseSurvey(raw) {
        const structured = extractStructuredSurvey(raw);

        if (structured && structured.questions.length) {
            return structured;
        }

        let text = "";

        if (typeof raw === "string") {
            text = raw;
        } else if (raw && typeof raw === "object") {
            text =
                raw.text ||
                raw.content ||
                raw.message ||
                raw.response ||
                raw.output ||
                JSON.stringify(raw, null, 2);
        }

        // Try JSON embedded inside an AI response.
        const match = String(text).match(
            /\{[\s\S]*"questions"\s*:[\s\S]*\}/i
        );

        if (match) {
            try {
                const extracted = extractStructuredSurvey(
                    JSON.parse(match[0])
                );

                if (extracted && extracted.questions.length) {
                    return extracted;
                }
            } catch (_) {}
        }

        return parseTextSurvey(text);
    }

    function showRawResponse(raw) {
        result.replaceChildren();

        const warning = element(
            "div",
            "alert alert-warning",
            "AI generation succeeded, but the response did not contain recognizable questions. Raw AI response:"
        );

        const output = element("pre", "questra-raw-response");

        output.style.whiteSpace = "pre-wrap";
        output.style.overflowWrap = "anywhere";
        output.style.maxHeight = "420px";
        output.style.overflowY = "auto";

        output.textContent = typeof raw === "string"
            ? raw
            : JSON.stringify(raw, null, 2);

        result.append(warning, output);
    }

    // Render the generated survey on the existing page.
    function render() {
        result.replaceChildren();

        if (!survey) return;

        const header = element("div", "questra-generated-survey-header");

        header.appendChild(element(
            "span",
            "questra-generated-eyebrow",
            "QUESTRA GENERATED SURVEY"
        ));

        const title = element("input", "form-control questra-edit-title");
        title.value = survey.title || "";
        title.placeholder = "Survey title";

        title.addEventListener("input", () => {
            survey.title = title.value;
        });

        header.appendChild(title);

        const description = element(
            "textarea",
            "form-control questra-edit-description"
        );

        description.rows = 3;
        description.value = survey.description || "";
        description.placeholder = "Survey description";

        description.addEventListener("input", () => {
            survey.description = description.value;
        });

        header.appendChild(description);
        result.appendChild(header);

        result.appendChild(element(
            "h4",
            "questra-generated-section-title",
            `Survey Questions (${survey.questions.length})`
        ));

        survey.questions.forEach((question, index) => {
            const card = element(
                "article",
                "questra-generated-question-card"
            );

            const heading = element(
                "div",
                "questra-generated-question-header"
            );

            heading.appendChild(element(
                "span",
                "questra-generated-question-number",
                `QUESTION ${index + 1}`
            ));

            const type = element("select", "form-select");

            [
                ["text", "Text"],
                ["multiple-choice", "Multiple Choice"],
                ["checkbox", "Checkbox"],
                ["dropdown", "Dropdown"],
                ["rating", "Rating"],
                ["yes-no", "Yes / No"]
            ].forEach(([value, label]) => {
                const option = element("option", "", label);
                option.value = value;
                type.appendChild(option);
            });

            type.value = question.questionType;

            type.addEventListener("change", () => {
                question.questionType = type.value;

                if (!["multiple-choice", "checkbox", "dropdown"].includes(type.value)) {
                    question.options = [];
                } else if (!question.options.length) {
                    question.options = ["Option 1", "Option 2"];
                }

                render();
            });

            heading.appendChild(type);
            card.appendChild(heading);

            const questionInput = element(
                "textarea",
                "form-control questra-question-editor"
            );

            questionInput.rows = 2;
            questionInput.value = question.questionText;
            questionInput.placeholder = "Enter question";

            questionInput.addEventListener("input", () => {
                question.questionText = questionInput.value;
            });

            card.appendChild(questionInput);

            if (["multiple-choice", "checkbox", "dropdown"].includes(question.questionType)) {
                const optionsBox = element("div", "questra-generated-options");

                optionsBox.appendChild(element("strong", "", "Answer Options"));

                question.options.forEach((option, optionIndex) => {
                    const row = element("div", "d-flex gap-2 mb-2");

                    const optionInput = element("input", "form-control");
                    optionInput.type = "text";
                    optionInput.value = option;
                    optionInput.placeholder = `Option ${optionIndex + 1}`;

                    optionInput.addEventListener("input", () => {
                        question.options[optionIndex] = optionInput.value;
                    });

                    const removeOption = element(
                        "button",
                        "btn btn-outline-danger",
                        "×"
                    );

                    removeOption.type = "button";

                    removeOption.addEventListener("click", () => {
                        question.options.splice(optionIndex, 1);
                        render();
                    });

                    row.append(optionInput, removeOption);
                    optionsBox.appendChild(row);
                });

                const addOption = element(
                    "button",
                    "btn btn-sm btn-outline-primary mt-2",
                    "+ Add Option"
                );

                addOption.type = "button";

                addOption.addEventListener("click", () => {
                    question.options.push(
                        `Option ${question.options.length + 1}`
                    );
                    render();
                });

                optionsBox.appendChild(addOption);
                card.appendChild(optionsBox);
            }

            const requiredLabel = element("label", "form-check mt-2");
            const requiredInput = element("input", "form-check-input");

            requiredInput.type = "checkbox";
            requiredInput.checked = Boolean(question.required);

            requiredInput.addEventListener("change", () => {
                question.required = requiredInput.checked;
            });

            requiredLabel.append(
                requiredInput,
                document.createTextNode(" Required question")
            );

            card.appendChild(requiredLabel);

            const actions = element(
                "div",
                "d-flex justify-content-end mt-3"
            );

            const remove = element(
                "button",
                "btn btn-sm btn-outline-danger",
                "Remove Question"
            );

            remove.type = "button";

            remove.addEventListener("click", () => {
                survey.questions.splice(index, 1);
                render();
            });

            actions.appendChild(remove);
            card.appendChild(actions);

            result.appendChild(card);
        });

        const addQuestion = element(
            "button",
            "btn btn-outline-primary mt-3",
            "+ Add Question"
        );

        addQuestion.type = "button";

        addQuestion.addEventListener("click", () => {
            survey.questions.push({
                questionText: "",
                questionType: "text",
                options: [],
                required: false
            });

            render();
        });

        result.appendChild(addQuestion);

        const controls = element("div", "d-flex flex-wrap gap-2 mt-4");

        const draft = element(
            "button",
            "btn btn-outline-primary",
            "Save as Draft"
        );

        draft.type = "button";
        draft.addEventListener("click", () => saveSurvey("draft"));

        const publish = element(
            "button",
            "btn btn-primary",
            "Publish Survey"
        );

        publish.type = "button";
        publish.addEventListener("click", () => saveSurvey("published"));

        controls.append(draft, publish);
        result.appendChild(controls);
    }

    // Keep the existing backend save endpoint and authentication.
    async function saveSurvey(surveyStatus) {
        if (saving || !survey) return;

        const authToken = token();

        if (!authToken) {
            alert("Your session has expired. Please log in again.");
            return;
        }

        if (!survey.title.trim()) {
            alert("Please enter a survey title.");
            return;
        }

        if (!survey.questions.length) {
            alert("Add at least one question before saving.");
            return;
        }

        const questions = survey.questions.map(q => ({
            questionText: q.questionText.trim(),
            questionType: q.questionType,
            options: (q.options || [])
                .map(option => String(option).trim())
                .filter(Boolean),
            required: Boolean(q.required)
        }));

        if (questions.some(q => !q.questionText)) {
            alert("Please complete or remove empty questions.");
            return;
        }

        if (questions.some(q =>
            ["multiple-choice", "checkbox", "dropdown"].includes(q.questionType) &&
            q.options.length < 2
        )) {
            alert("Choice questions require at least two options.");
            return;
        }

        saving = true;

        status.textContent = surveyStatus === "published"
            ? "Publishing survey..."
            : "Saving draft...";

        try {
            const response = await fetch(`${API}/surveys`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${authToken}`
                },
                body: JSON.stringify({
                    title: survey.title.trim(),
                    description: survey.description.trim(),
                    questions,
                    status: surveyStatus
                })
            });

            const data = await response.json();

            if (!response.ok || data.success === false) {
                throw new Error(data.message || "Unable to save survey.");
            }

            const savedSurvey =
                data.data?.survey ||
                data.survey ||
                data.data ||
                data;

            const surveyId = savedSurvey?._id || savedSurvey?.id;

            if (!surveyId) {
                console.error("Survey save response:", data);
                throw new Error("Survey ID was not returned by the backend.");
            }

            status.textContent = "Survey saved successfully. Opening editor...";

            // Generator and editor are both inside frontend/pages/.
            window.location.href =
                `edit-survey.html?id=${encodeURIComponent(surveyId)}`;

        } catch (error) {
            console.error("QUESTRA save error:", error);
            status.textContent = error.message || "Unable to save survey.";
            alert(status.textContent);
        } finally {
            saving = false;
        }
    }

    // ==========================================
    // WISE — GENERATE MORE AI QUESTIONS
    // ==========================================

    async function generateMoreQuestions(count = 1) {
        if (!survey) return false;

        count = Math.max(1, Math.min(20, Number(count) || 1));

        const authToken = token();

        if (!authToken) {
            throw new Error("Please log in again.");
        }

        const topic = input.value.trim() ||
            survey.title ||
            "Survey";

        const prompt = `
        Generate exactly ${count} additional survey questions.

        Survey title: ${survey.title}
        Survey description: ${survey.description}
        Existing questions:
        ${survey.questions.map((q, i) =>
            `${i + 1}. ${q.questionText}`
        ).join("\n")}

        Requirements:
        - Create exactly ${count} NEW questions.
        - Do not repeat existing questions.
        - Use appropriate question types.
        - Include at least two options for choice questions.
        - Return structured JSON with a questions array.
        - Do not return explanations outside the JSON.

        Survey topic: ${topic}
        `;

        const response = await fetch(`${API}/questra/generate`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${authToken}`
            },
            body: JSON.stringify({ topic: prompt })
        });

        const data = await response.json();

        if (!response.ok || data.success === false) {
            throw new Error(data.message || "Could not generate more questions.");
        }

        const raw =
            data.data ??
            data.result ??
            data.survey ??
            data.output ??
            data.response ??
            data.message ??
            data;

        const additionalSurvey = parseSurvey(raw);

        if (!additionalSurvey.questions.length) {
            throw new Error("AI did not return recognizable questions.");
        }

        const existingTexts = new Set(
            survey.questions.map(q =>
                q.questionText.trim().toLowerCase()
            )
        );

        const newQuestions = additionalSurvey.questions
            .filter(q =>
                !existingTexts.has(q.questionText.trim().toLowerCase())
            )
            .slice(0, count);

        if (!newQuestions.length) {
            throw new Error("AI returned duplicate questions.");
        }

        survey.questions.push(...newQuestions);

        render();

        return newQuestions.length;
    }

    // Existing AI generation endpoint, request body and JWT remain unchanged.
    submit.addEventListener("click", async () => {
        const topic = input.value.trim();

        if (!topic) {
            result.textContent = "Please describe the survey you want to create.";
            return;
        }

        const authToken = token();

        if (!authToken) {
            result.textContent = "Your session has expired. Please log in again.";
            return;
        }

        submit.disabled = true;
        submit.textContent = "Creating Survey...";
        status.textContent = "QUESTRA is thinking...";
        result.textContent = "Generating your survey...";

        try {
            const response = await fetch(`${API}/questra/generate`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${authToken}`
                },
                body: JSON.stringify({ topic })
            });

            const data = await response.json();

            if (!response.ok || data.success === false) {
                throw new Error(data.message || "Unable to generate survey.");
            }

            // Accept common response properties from the existing backend.
            const aiResponse =
                data.data ??
                data.result ??
                data.survey ??
                data.output ??
                data.response ??
                data.message ??
                data;

            console.log("QUESTRA AI RESPONSE:", aiResponse);

            survey = parseSurvey(aiResponse);

            console.log("QUESTRA PARSED SURVEY:", survey);

            if (!survey.questions.length) {
                showRawResponse(aiResponse);
                status.textContent =
                    "Generation succeeded, but questions could not be extracted.";
                return;
            }

            render();

            status.textContent =
                `Survey generated successfully. ${survey.questions.length} questions are ready.`;

            if (window.questraSpeak) {
                window.questraSpeak(
                    `Your survey draft is ready with ${survey.questions.length} questions. You can edit your questions or save the survey.`
                );
            }

        } catch (error) {
            console.error("QUESTRA generation error:", error);
            result.textContent = error.message || "Something went wrong.";
            status.textContent = "Generation failed";
        } finally {
            submit.disabled = false;
            submit.innerHTML =
                '<i class="bi bi-stars"></i> Generate Survey';
        }
    });

    // Preserve WISE access to the generated survey.
   
// ==========================================
// WISE VOICE ASSISTANT — GENERATOR INTEGRATION
// ==========================================

function addQuestion(question = {}) {
    if (!survey) return false;

    survey.questions.push({
        questionText: question.questionText || "",
        questionType: normalizeType(question.questionType || "text"),
        options: Array.isArray(question.options)
            ? question.options
            : [],
        required: Boolean(question.required)
    });

    render();
    return true;
}

function removeQuestion(index) {
    if (!survey || index < 0 || index >= survey.questions.length) {
        return false;
    }

    survey.questions.splice(index, 1);
    render();
    return true;
}

function editQuestion(index, newText) {
    if (!survey || !survey.questions[index] || !newText?.trim()) {
        return false;
    }

    survey.questions[index].questionText = newText.trim();
    render();
    return true;
}

function changeQuestionType(index, newType) {
    if (!survey || !survey.questions[index]) return false;

    const type = normalizeType(newType);
    const question = survey.questions[index];

    question.questionType = type;

    if (["multiple-choice", "checkbox", "dropdown"].includes(type)) {
        if (!question.options || question.options.length < 2) {
            question.options = ["Option 1", "Option 2"];
        }
    } else {
        question.options = [];
    }

    render();
    return true;
}

function addOption(index, optionText) {
    if (!survey || !survey.questions[index] || !optionText?.trim()) {
        return false;
    }

    const question = survey.questions[index];

    if (!["multiple-choice", "checkbox", "dropdown"].includes(question.questionType)) {
        return false;
    }

    question.options.push(optionText.trim());
    render();
    return true;
}

function removeOption(index, optionIndex) {
    if (!survey || !survey.questions[index]) return false;

    const question = survey.questions[index];

    if (!question.options || optionIndex < 0 ||
        optionIndex >= question.options.length) {
        return false;
    }

    if (question.options.length <= 2) {
        return false;
    }

    question.options.splice(optionIndex, 1);
    render();
    return true;
}

function readSurvey() {
    if (!survey) return "No survey has been generated yet.";

    return survey.questions.map((q, i) => {
        const options = q.options?.length
            ? ` Options: ${q.options.join(", ")}.`
            : "";

        return `Question ${i + 1}: ${q.questionText}. Type: ${q.questionType}.${options}`;
    }).join("\n");
}

// Public API for the shared WISE assistant.
window.questraGeneratedSurvey = {
    get: () => survey,
    render,
    save: saveSurvey,
    addQuestion,
    removeQuestion,
    editQuestion,
    changeQuestionType,
    addOption,
    removeOption,
    read: readSurvey,
    generateMore: generateMoreQuestions,
};

// Handle commands sent by the shared WISE file.
document.addEventListener("questra-ai-action", (event) => {
    const action = event.detail || {};
    const name = String(action.action || action.type || "").toLowerCase();

    const index = Number(action.index ?? action.questionIndex ?? 0);
    const optionIndex = Number(action.optionIndex ?? 0);

    let success = false;

    switch (name) {
        case "add_question":
        case "add-question":
            success = addQuestion(action.question || action.data || {});
            break;

        case "remove_question":
        case "remove-question":
            success = removeQuestion(index);
            break;

        case "edit_question":
        case "edit-question":
            success = editQuestion(
                index,
                action.questionText || action.text
            );
            break;

        case "change_question_type":
        case "change-question-type":
            success = changeQuestionType(index, action.questionType || action.value);
            break;

        case "add_option":
        case "add-option":
            success = addOption(index, action.option || action.text);
            break;

        case "remove_option":
        case "remove-option":
            success = removeOption(index, optionIndex);
            break;

        case "read_questions":
        case "read-questions":
            if (window.questraSpeak) {
                window.questraSpeak(readSurvey());
                success = Boolean(survey);
            }
            break;

        case "save_draft":
        case "save-draft":
            saveSurvey("draft");
            success = Boolean(survey);
            break;

        case "publish":
        case "publish_survey":
        case "publish-survey":
            saveSurvey("published");
            success = Boolean(survey);
            break;
    }

    document.dispatchEvent(new CustomEvent("questra-action-result", {
        detail: {
            action: name,
            success,
            message: success
                ? "Action completed."
                : "Action could not be completed."
        }
    }));
});


});
