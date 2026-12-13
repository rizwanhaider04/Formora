document.addEventListener("DOMContentLoaded", async () => {

    const previewContent = document.getElementById("previewContent");

    // Get Survey ID from URL
    const params = new URLSearchParams(window.location.search);
    const surveyId = params.get("id");

    // Check Survey ID
    if (!surveyId) {
        showError("No survey was selected for preview.");
        return;
    }

    // HTML Escape Helper
    function escapeHTML(value = "") {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    // Display Error
    function showError(message) {
        previewContent.innerHTML = `
            <div class="error-state">
                <i class="bi bi-exclamation-circle text-danger"
                   style="font-size:45px;"></i>

                <h3 class="mt-3">Unable to Load Survey</h3>

                <p class="text-muted">${escapeHTML(message)}</p>

                <a href="my-surveys.html" class="btn btn-primary mt-3">
                    Back to My Surveys
                </a>
            </div>
        `;
    }

    // Render Individual Question
    function renderQuestion(question, index) {

        const questionText = escapeHTML(question.questionText);
        const questionType = question.questionType;
        const required = question.required ? "required" : "";
        const requiredMark = question.required
            ? '<span class="required-mark">*</span>'
            : "";

        let inputHTML = "";

        switch (questionType) {

            case "text":
                inputHTML = `
                    <textarea class="preview-input"
                        rows="3"
                        placeholder="Your answer..."
                        ${required}></textarea>
                `;
                break;

            case "multiple-choice":
                inputHTML = (question.options || []).map(option => `
                    <label class="preview-option">
                        <input type="radio"
                            name="question_${index}"
                            value="${escapeHTML(option)}"
                            ${required}>
                        ${escapeHTML(option)}
                    </label>
                `).join("");
                break;

            case "checkbox":
                inputHTML = (question.options || []).map(option => `
                    <label class="preview-option">
                        <input type="checkbox"
                            name="question_${index}"
                            value="${escapeHTML(option)}">
                        ${escapeHTML(option)}
                    </label>
                `).join("");
                break;

            case "dropdown":
                inputHTML = `
                    <select class="preview-input" ${required}>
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
                    <div class="d-flex gap-3 flex-wrap">
                        ${[1, 2, 3, 4, 5].map(number => `
                            <label class="preview-option">
                                <input type="radio"
                                    name="question_${index}"
                                    value="${number}"
                                    ${required}>
                                ${number}
                            </label>
                        `).join("")}
                    </div>
                `;
                break;

            case "yes-no":
                inputHTML = `
                    <div class="d-flex gap-4">
                        <label class="preview-option">
                            <input type="radio"
                                name="question_${index}"
                                value="Yes"
                                ${required}>
                            Yes
                        </label>

                        <label class="preview-option">
                            <input type="radio"
                                name="question_${index}"
                                value="No">
                            No
                        </label>
                    </div>
                `;
                break;

            default:
                inputHTML = `
                    <input type="text"
                        class="preview-input"
                        placeholder="Your answer...">
                `;
        }

        return `
            <div class="preview-question">

                <h5>
                    ${index + 1}. ${questionText}
                    ${requiredMark}
                </h5>

                ${inputHTML}

            </div>
        `;
    }

    // Render Complete Survey
    function renderSurvey(survey) {

        document.title = `${survey.title} | Formora Preview`;

        const questionsHTML = (survey.questions || [])
            .map((question, index) => renderQuestion(question, index))
            .join("");

        previewContent.innerHTML = `

            <h1>${escapeHTML(survey.title)}</h1>

            <p class="preview-description">
                ${escapeHTML(survey.description || "No description provided.")}
            </p>

            <div class="alert alert-info py-2">
                <i class="bi bi-info-circle me-2"></i>
                Preview mode — responses cannot be submitted here.
            </div>

            ${questionsHTML || `
                <p class="text-muted">
                    This survey does not contain any questions yet.
                </p>
            `}

        `;
    }

    // Fetch Survey
    try {

        const response = await FormoraAPI.get(`/surveys/${surveyId}`);

        const survey = response.data?.survey || response.data;

        if (!survey || !survey._id) {
            showError("Survey information was not found.");
            return;
        }

        renderSurvey(survey);

    } catch (error) {

        console.error("Survey Preview Error:", error);

        showError(
            error.message || "Something went wrong while loading the survey."
        );

    }

});