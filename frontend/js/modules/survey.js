document.addEventListener("DOMContentLoaded", async () => {

    const surveyContent = document.getElementById("surveyContent");

    const params = new URLSearchParams(window.location.search);
    const surveyId = params.get("id");
    const openedFromMySurveys = params.get("source") === "my-surveys";

    let currentSurvey = null;

    // HTML Escape
    function escapeHTML(value = "") {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    // Display Message
    function showMessage(message, type = "danger") {
        surveyContent.innerHTML = `
            <div class="alert alert-${type} mb-0">
                ${escapeHTML(message)}
                <div class="mt-3">
                    <a href="../index.html" class="btn btn-outline-primary">
                        Go to Formora
                    </a>
                </div>
            </div>
        `;
    }

    if (!surveyId) {
        showMessage("Invalid survey link. No survey ID was provided.");
        return;
    }

    // Render Question
    function renderQuestion(question, index) {

        const questionId = question._id || `question_${index}`;
        const required = question.required ? "required" : "";

        let inputHTML = "";

        switch (question.questionType) {

            case "text":
                inputHTML = `
                    <textarea
                        class="survey-input"
                        name="${escapeHTML(questionId)}"
                        rows="3"
                        placeholder="Write your answer..."
                        ${required}
                    ></textarea>
                `;
                break;

            case "multiple-choice":
                inputHTML = (question.options || []).map((option, optionIndex) => `
                    <label class="survey-option">
                        <input
                            type="radio"
                            name="${escapeHTML(questionId)}"
                            value="${escapeHTML(option)}"
                            ${required && optionIndex === 0 ? "required" : ""}
                        >
                        ${escapeHTML(option)}
                    </label>
                `).join("");
                break;

            case "checkbox":
                inputHTML = (question.options || []).map(option => `
                    <label class="survey-option">
                        <input
                            type="checkbox"
                            name="${escapeHTML(questionId)}"
                            value="${escapeHTML(option)}"
                        >
                        ${escapeHTML(option)}
                    </label>
                `).join("");
                break;

            case "dropdown":
                inputHTML = `
                    <select
                        class="survey-input"
                        name="${escapeHTML(questionId)}"
                        ${required}
                    >
                        <option value="">Select an option</option>

                        ${(question.options || []).map(option => `
                            <option value="${escapeHTML(option)}">
                                ${escapeHTML(option)}
                            </option>
                        `).join("")}

                    </select>
                `;
                break;

            case "rating":
                inputHTML = `
                    <div class="d-flex gap-4 flex-wrap">
                        ${[1, 2, 3, 4, 5].map((number, optionIndex) => `
                            <label class="survey-option">
                                <input
                                    type="radio"
                                    name="${escapeHTML(questionId)}"
                                    value="${number}"
                                    ${required && optionIndex === 0 ? "required" : ""}
                                >
                                ${number}
                            </label>
                        `).join("")}
                    </div>
                `;
                break;

            case "yes-no":
                inputHTML = `
                    <label class="survey-option">
                        <input
                            type="radio"
                            name="${escapeHTML(questionId)}"
                            value="Yes"
                            ${required ? "required" : ""}
                        >
                        Yes
                    </label>

                    <label class="survey-option">
                        <input
                            type="radio"
                            name="${escapeHTML(questionId)}"
                            value="No"
                        >
                        No
                    </label>
                `;
                break;

            default:
                inputHTML = `
                    <input
                        type="text"
                        class="survey-input"
                        name="${escapeHTML(questionId)}"
                    >
                `;
        }

        return `
            <div class="survey-question">

                <label class="question-label">
                    ${index + 1}. ${escapeHTML(question.questionText)}
                    ${question.required ? '<span class="required-mark">*</span>' : ""}
                </label>

                ${inputHTML}

            </div>
        `;
    }

    // Display Complete Survey
    function renderSurvey(survey) {

        currentSurvey = survey;

        document.title = `${survey.title} | Formora`;

        const questionsHTML = (survey.questions || [])
            .map((question, index) => renderQuestion(question, index))
            .join("");

        surveyContent.innerHTML = `

            <h1>${escapeHTML(survey.title)}</h1>

            <p class="survey-description">
                ${escapeHTML(survey.description || "")}
            </p>

            <div class="alert alert-light border">
                <i class="bi bi-info-circle me-2"></i>
                Please answer the following questions.
                Fields marked with * are required.
            </div>

            <form id="responseForm">

                ${questionsHTML}

                <div id="responseMessage" class="mt-3"></div>

                <button type="submit" class="submit-survey mt-3" id="submitButton">
                    Submit Response
                    <i class="bi bi-arrow-right ms-2"></i>
                </button>

            </form>
        `;

        document.getElementById("responseForm")
            .addEventListener("submit", submitResponse);
    }

    // Collect Answers
    function collectAnswers(form) {

        const answers = [];

        currentSurvey.questions.forEach((question, index) => {

            const questionId = question._id || `question_${index}`;

            const elements = form.querySelectorAll(
                `[name="${CSS.escape(questionId)}"]`
            );

            let answer = null;

            if (question.questionType === "checkbox") {

                answer = Array.from(elements)
                    .filter(element => element.checked)
                    .map(element => element.value);

            } else if (
                question.questionType === "multiple-choice" ||
                question.questionType === "rating" ||
                question.questionType === "yes-no"
            ) {

                const selected = Array.from(elements)
                    .find(element => element.checked);

                answer = selected ? selected.value : null;

            } else {

                answer = elements.length ? elements[0].value.trim() : null;

            }

            answers.push({
                questionId,
                answer
            });

        });

        return answers;
    }

    // Submit Response
    async function submitResponse(event) {

        event.preventDefault();

        const form = event.target;
        const submitButton = document.getElementById("submitButton");
        const messageBox = document.getElementById("responseMessage");

        if (!form.reportValidity()) return;

        const answers = collectAnswers(form);

        // Required question validation
        for (let index = 0; index < currentSurvey.questions.length; index++) {

            const question = currentSurvey.questions[index];
            const answer = answers[index].answer;

            const isEmpty =
                answer === null ||
                answer === "" ||
                (Array.isArray(answer) && answer.length === 0);

            if (question.required && isEmpty) {

                messageBox.innerHTML = `
                    <div class="alert alert-danger">
                        Please answer question ${index + 1}.
                    </div>
                `;

                return;
            }
        }

        try {

            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";

            await FormoraAPI.post(
                `/responses/${surveyId}`,
                { answers }
            );

surveyContent.innerHTML = `
    <div class="submission-success text-center">

        <div class="success-icon">
            <i class="bi bi-check-lg"></i>
        </div>

        <span class="success-label">SUBMISSION COMPLETE</span>

        <h2>Response Submitted Successfully!</h2>

        <p>
            Thank you for sharing your feedback.
            Your response has been recorded successfully.
        </p>

        <a href="${openedFromMySurveys ? "my-surveys.html" : "../index.html"}"
           class="success-return-btn">
            <i class="bi ${openedFromMySurveys ? "bi-arrow-left" : "bi-house"}"></i>
            ${openedFromMySurveys ? "Back to My Surveys" : "Back to Formora"}
        </a>

    </div>
`;} catch (error) {

            console.error("Response Submission Error:", error);

            messageBox.innerHTML = `
                <div class="alert alert-danger">
                    ${escapeHTML(error.message || "Unable to submit your response.")}
                </div>
            `;

            submitButton.disabled = false;
            submitButton.innerHTML = `
                Submit Response
                <i class="bi bi-arrow-right ms-2"></i>
            `;
        }
    }

    // Load Public Survey
    try {

        const response = await fetch(
            `${window.APP_CONFIG.API_BASE_URL}/surveys/public/${encodeURIComponent(surveyId)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load this survey.");
        }

        const survey = data.data?.survey || data.data;

        if (!survey || !survey._id) {
            throw new Error("Survey information could not be found.");
        }

        if (survey.status !== "published") {
            throw new Error("This survey is not currently available.");
        }

        renderSurvey(survey);

    } catch (error) {

        console.error("Public Survey Error:", error);

        showMessage(
            error.message || "Something went wrong while loading the survey."
        );
    }

});