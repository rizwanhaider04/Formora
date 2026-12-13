// ==========================================
// FORMORA - SURVEY BUILDER MODULE
// ==========================================

// Authentication Check

const token = localStorage.getItem(window.APP_CONFIG.TOKEN_KEY);
const savedUser = localStorage.getItem(window.APP_CONFIG.USER_KEY);

if (!token || !savedUser) {
    window.location.href = "login.html";
}


// DOM Elements

const surveyForm = document.getElementById("surveyForm");
const questionsContainer = document.getElementById("questionsContainer");
const addQuestionButton = document.getElementById("addQuestionButton");

const surveyMessage = document.getElementById("surveyMessage");
const saveSurveyButton = document.getElementById("saveSurveyButton");

let questionCounter = 0;


// ==========================================
// DISPLAY USER INFORMATION
// ==========================================

try {

    const user = JSON.parse(savedUser);

    document.getElementById("userName").textContent =
        user.name || "User";

    document.getElementById("userAvatar").textContent =
        (user.name || "U").charAt(0).toUpperCase();

} catch (error) {

    console.error("User information error:", error);

    localStorage.removeItem(window.APP_CONFIG.TOKEN_KEY);
    localStorage.removeItem(window.APP_CONFIG.USER_KEY);

    window.location.href = "login.html";
}


// ==========================================
// ADD NEW QUESTION
// ==========================================

function addQuestion() {

    questionCounter++;

    const questionNumber = questionCounter;

    const questionCard = document.createElement("div");

    questionCard.className = "question-card";

    questionCard.dataset.questionId = questionNumber;

    questionCard.innerHTML = `

        <div class="question-card-header">

            <div class="question-number">

                <span>${questionsContainer.children.length + 1}</span>

                Question

            </div>

            <button
                type="button"
                class="remove-question-button"
                title="Remove Question"
            >

                <i class="bi bi-trash"></i>

            </button>

        </div>


        <div class="builder-form-group">

            <label>
                Question Text <span>*</span>
            </label>

            <input
                type="text"
                class="question-text"
                placeholder="Enter your question here..."
                maxlength="500"
                required
            >

        </div>


        <div class="question-fields">

            <div class="builder-form-group">

                <label>Question Type</label>

                <select class="question-type">

                    <option value="text">Short Text</option>

                    <option value="multiple-choice">Multiple Choice</option>

                    <option value="checkbox">Checkboxes</option>

                    <option value="dropdown">Dropdown</option>

                    <option value="rating">Rating (1-5)</option>

                    <option value="yes-no">Yes / No</option>

                </select>

            </div>

        </div>


        <div class="question-options" hidden>

            <label>Answer Options</label>

            <input
                type="text"
                class="question-option-input"
                placeholder="Enter options separated by commas (e.g. Excellent, Good, Average, Poor)"
            >

            <small>
                Separate each option with a comma.
            </small>

        </div>


        <label class="question-required">

            <input
                type="checkbox"
                class="question-required-input"
                checked
            >

            Required Question

        </label>

    `;


    questionsContainer.appendChild(questionCard);


    // Remove Question

    const removeButton = questionCard.querySelector(
        ".remove-question-button"
    );

    removeButton.addEventListener("click", function () {

        questionCard.remove();

        updateQuestionNumbers();

    });


    // Question Type Change

    const questionType = questionCard.querySelector(".question-type");

    const optionsContainer = questionCard.querySelector(".question-options");

    questionType.addEventListener("change", function () {

        const selectedType = this.value;

        const needsOptions = [
            "multiple-choice",
            "checkbox",
            "dropdown"
        ].includes(selectedType);

        optionsContainer.hidden = !needsOptions;

    });


    updateQuestionNumbers();

}


// ==========================================
// UPDATE QUESTION NUMBERS
// ==========================================

function updateQuestionNumbers() {

    const questionCards = questionsContainer.querySelectorAll(
        ".question-card"
    );

    questionCards.forEach((card, index) => {

        const numberElement = card.querySelector(".question-number span");

        numberElement.textContent = index + 1;

    });

}


// ==========================================
// ADD QUESTION BUTTON
// ==========================================

addQuestionButton.addEventListener("click", addQuestion);


// Start with one question

addQuestion();


// ==========================================
// COLLECT QUESTION DATA
// ==========================================

function collectQuestions() {

    const questionCards = questionsContainer.querySelectorAll(
        ".question-card"
    );

    const questions = [];

    questionCards.forEach((card, index) => {

        const questionText = card.querySelector(
            ".question-text"
        ).value.trim();

        const questionType = card.querySelector(
            ".question-type"
        ).value;

        const isRequired = card.querySelector(
            ".question-required-input"
        ).checked;


        let options = [];


        // Collect Options

        if (
            ["multiple-choice", "checkbox", "dropdown"].includes(questionType)
        ) {

            const optionInput = card.querySelector(
                ".question-option-input"
            );

            options = optionInput.value
                .split(",")
                .map(option => option.trim())
                .filter(option => option.length > 0);


            if (options.length < 2) {

                throw new Error(
                    `Question ${index + 1}: Please provide at least two options.`
                );

            }

        }


        if (!questionText) {

            throw new Error(
                `Please enter the text for Question ${index + 1}.`
            );

        }


        questions.push({

            questionText: questionText,

            questionType: questionType,

            options: options,

            required: isRequired

        });

    });


    if (questions.length === 0) {

        throw new Error("Please add at least one question.");

    }


    return questions;

}


// ==========================================
// DISPLAY MESSAGE
// ==========================================

function showSurveyMessage(message, type) {

    surveyMessage.textContent = message;

    surveyMessage.className = `survey-message ${type}`;

    surveyMessage.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


function hideSurveyMessage() {

    surveyMessage.textContent = "";

    surveyMessage.className = "survey-message";

}


// ==========================================
// SAVE SURVEY
// ==========================================

surveyForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    hideSurveyMessage();


    const title = document.getElementById("surveyTitle").value.trim();

    const description = document.getElementById(
        "surveyDescription"
    ).value.trim();

    const status = document.getElementById("surveyStatus").value;


    if (!title) {

        showSurveyMessage(
            "Please enter a survey title.",
            "error"
        );

        return;

    }


    let questions;

    try {

        questions = collectQuestions();

    } catch (error) {

        showSurveyMessage(error.message, "error");

        return;

    }


    const surveyData = {

        title: title,

        description: description,

        questions: questions,

        status: status

    };


    try {

        saveSurveyButton.disabled = true;

        saveSurveyButton.innerHTML = `
            <span class="spinner-border spinner-border-sm"></span>
            Saving Survey...
        `;


        const response = await FormoraAPI.post(
            "/surveys",
            surveyData
        );


        showSurveyMessage(
            response.message || "Survey saved successfully!",
            "success"
        );


        surveyForm.reset();

        questionsContainer.innerHTML = "";

        addQuestion();


        setTimeout(() => {

            window.location.href = "dashboard.html";

        }, 1800);


    } catch (error) {

        console.error("Survey saving error:", error);

        showSurveyMessage(
            error.message || "Unable to save survey. Please try again.",
            "error"
        );

    } finally {

        saveSurveyButton.disabled = false;

        saveSurveyButton.innerHTML = `
            <i class="bi bi-check2-circle"></i>
            Save Survey
        `;

    }

});


// ==========================================
// LOGOUT
// ==========================================

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", function () {

        localStorage.removeItem(window.APP_CONFIG.TOKEN_KEY);

        localStorage.removeItem(window.APP_CONFIG.USER_KEY);

        window.location.href = "login.html";

    });

}


// ==========================================
// CURRENT YEAR
// ==========================================

const currentYearElement = document.getElementById("currentYear");

if (currentYearElement) {

    currentYearElement.textContent = new Date().getFullYear();

}