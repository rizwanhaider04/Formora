document.addEventListener("DOMContentLoaded", async () => {

    // Authentication
    const token = localStorage.getItem(window.APP_CONFIG.TOKEN_KEY);
    const savedUser = localStorage.getItem(window.APP_CONFIG.USER_KEY);

    if (!token || !savedUser) {
        window.location.href = "login.html";
        return;
    }

    let user;

    try {
        user = JSON.parse(savedUser);
    } catch {
        window.location.href = "login.html";
        return;
    }

    // DOM Elements
    const form = document.getElementById("editSurveyForm");
    const titleInput = document.getElementById("surveyTitle");
    const descriptionInput = document.getElementById("surveyDescription");
    const questionsContainer = document.getElementById("questionsContainer");
    const addQuestionButton = document.getElementById("addQuestionButton");
    const statusInput = document.getElementById("surveyStatus");
    const messageBox = document.getElementById("surveyMessage");
    const updateButton = document.getElementById("updateSurveyButton");

    // User Information
    document.getElementById("userName").textContent = user.name;
    document.getElementById("userAvatar").textContent =
        user.name.charAt(0).toUpperCase();

    document.getElementById("currentYear").textContent =
        new Date().getFullYear();

    // Get Survey ID
    const params = new URLSearchParams(window.location.search);
    const surveyId = params.get("id");

    if (!surveyId) {
        showMessage("No survey selected for editing.", "danger");
        form.style.display = "none";
        return;
    }

    let originalSurvey = null;

    // Message Function
    function showMessage(message, type = "success") {
        messageBox.innerHTML = `
            <div class="alert alert-${type}">
                ${escapeHTML(message)}
            </div>
        `;
    }

    function escapeHTML(value = "") {
        return String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    // Question Types
    const questionTypes = [
        { value: "text", label: "Short Text" },
        { value: "multiple-choice", label: "Multiple Choice" },
        { value: "checkbox", label: "Checkboxes" },
        { value: "dropdown", label: "Dropdown" },
        { value: "rating", label: "Rating (1-5)" },
        { value: "yes-no", label: "Yes / No" }
    ];

    // Create Question Card
    function addQuestion(question = {}) {

        const questionNumber = questionsContainer.children.length + 1;

        const questionType = question.questionType || "text";

        const card = document.createElement("div");

        card.className = "question-card mb-3";

        card.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-3">

                <h5 class="question-heading mb-0">
                    Question ${questionNumber}
                </h5>

                <button type="button"
                    class="btn btn-sm btn-outline-danger remove-question">
                    <i class="bi bi-trash"></i> Remove
                </button>

            </div>

            <div class="mb-3">

                <label class="form-label">Question Text</label>

                <input
                    type="text"
                    class="form-control question-text"
                    value="${escapeHTML(question.questionText || "")}"
                    placeholder="Enter your question"
                    required
                >

            </div>

            <div class="mb-3">

                <label class="form-label">Question Type</label>

                <select class="form-select question-type">

                    ${questionTypes.map(type => `
                        <option value="${type.value}"
                            ${questionType === type.value ? "selected" : ""}>
                            ${type.label}
                        </option>
                    `).join("")}

                </select>

            </div>

            <div class="mb-3 options-wrapper"
                style="display:none;">

                <label class="form-label">
                    Options (separate with commas)
                </label>

                <input
                    type="text"
                    class="form-control question-options"
                    value="${escapeHTML((question.options || []).join(", "))}"
                    placeholder="Option 1, Option 2, Option 3"
                >

            </div>

            <div class="form-check">

                <input
                    type="checkbox"
                    class="form-check-input question-required"
                    ${question.required ? "checked" : ""}
                >

                <label class="form-check-label">
                    Required Question
                </label>

            </div>
        `;

        questionsContainer.appendChild(card);

        const typeSelect = card.querySelector(".question-type");
        const optionsWrapper = card.querySelector(".options-wrapper");

        function updateOptionsVisibility() {

            const type = typeSelect.value;

            if (["multiple-choice", "checkbox", "dropdown"].includes(type)) {
                optionsWrapper.style.display = "block";
            } else {
                optionsWrapper.style.display = "none";
            }
        }

        typeSelect.addEventListener("change", updateOptionsVisibility);

        card.querySelector(".remove-question").addEventListener("click", () => {

            card.remove();
            updateQuestionNumbers();

        });

        updateOptionsVisibility();
        updateQuestionNumbers();
    }

    // Update Question Numbers
    function updateQuestionNumbers() {

        const cards = questionsContainer.querySelectorAll(".question-card");

        cards.forEach((card, index) => {

            card.querySelector(".question-heading").textContent =
                `Question ${index + 1}`;

        });
    }

    // Load Existing Survey
    async function loadSurvey() {

        try {

            const response = await FormoraAPI.get(`/surveys/${surveyId}`);

            originalSurvey = response.data?.survey || response.data;

            if (!originalSurvey || !originalSurvey._id) {
                throw new Error("Survey information could not be found.");
            }

            titleInput.value = originalSurvey.title || "";
            descriptionInput.value = originalSurvey.description || "";

            statusInput.value =
                originalSurvey.status ||
                (originalSurvey.isPublished ? "published" : "draft");

            questionsContainer.innerHTML = "";

            (originalSurvey.questions || []).forEach(question => {
                addQuestion(question);
            });

            if (!originalSurvey.questions?.length) {
                addQuestion();
            }

        } catch (error) {

            console.error("Survey Loading Error:", error);

            showMessage(
                error.message || "Unable to load survey.",
                "danger"
            );

            updateButton.disabled = true;
        }
    }

    // Add New Question
    addQuestionButton.addEventListener("click", () => {
        addQuestion();
    });

    // Collect Updated Questions
    function collectQuestions() {

        const cards = questionsContainer.querySelectorAll(".question-card");

        const questions = [];

        cards.forEach(card => {

            const questionText =
                card.querySelector(".question-text").value.trim();

            const questionType =
                card.querySelector(".question-type").value;

            const required =
                card.querySelector(".question-required").checked;

            const optionsInput =
                card.querySelector(".question-options");

            const options = optionsInput
                ? optionsInput.value.split(",")
                    .map(option => option.trim())
                    .filter(Boolean)
                : [];

            questions.push({
                questionText,
                questionType,
                options,
                required
            });

        });

        return questions;
    }

    // Update Survey
    form.addEventListener("submit", async event => {

        event.preventDefault();

        const title = titleInput.value.trim();
        const description = descriptionInput.value.trim();
        const questions = collectQuestions();
        const status = statusInput.value;

        if (!title) {
            showMessage("Please enter a survey title.", "danger");
            return;
        }

        if (questions.length === 0) {
            showMessage("Please add at least one question.", "danger");
            return;
        }

        for (const question of questions) {

            if (!question.questionText) {
                showMessage("Please complete all question texts.", "danger");
                return;
            }

            if (
                ["multiple-choice", "checkbox", "dropdown"].includes(
                    question.questionType
                ) &&
                question.options.length < 2
            ) {
                showMessage(
                    "Each choice-based question needs at least two options.",
                    "danger"
                );
                return;
            }
        }

        const updatedData = {
            title,
            description,
            questions,
            status
        };

        try {

            updateButton.disabled = true;
            updateButton.innerHTML = `
                <span class="spinner-border spinner-border-sm me-2"></span>
                Updating...
            `;

            await FormoraAPI.put(
                `/surveys/${surveyId}`,
                updatedData
            );

            showMessage("Survey updated successfully!");

            setTimeout(() => {
                window.location.href = "my-surveys.html";
            }, 1500);

        } catch (error) {

            console.error("Survey Update Error:", error);

            showMessage(
                error.message || "Unable to update survey.",
                "danger"
            );

            updateButton.disabled = false;
            updateButton.innerHTML = `
                <i class="bi bi-check-circle me-2"></i>
                Update Survey
            `;
        }

    });

    // Logout
    document.getElementById("logoutButton").addEventListener("click", event => {

        event.preventDefault();

        localStorage.removeItem(window.APP_CONFIG.TOKEN_KEY);
        localStorage.removeItem(window.APP_CONFIG.USER_KEY);

        window.location.href = "login.html";

    });

    // Initial Load
    await loadSurvey();

});