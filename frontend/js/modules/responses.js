/* =========================================
   FORMORA — RESPONSES MANAGEMENT
========================================= */

// Authentication
const token = localStorage.getItem(APP_CONFIG.TOKEN_KEY);
const savedUser = JSON.parse(
    localStorage.getItem(APP_CONFIG.USER_KEY) || "null"
);

if (!token || !savedUser) {
    window.location.href = "login.html";
}


// DOM Elements
const userName = document.getElementById("userName");
const userAvatar = document.getElementById("userAvatar");

const totalResponsesElement =
    document.getElementById("totalResponses");

const surveysWithResponsesElement =
    document.getElementById("surveysWithResponses");

const latestResponsesElement =
    document.getElementById("latestResponses");

const surveySelect =
    document.getElementById("surveySelect");

const responseSearch =
    document.getElementById("responseSearch");

const responsesTableBody =
    document.getElementById("responsesTableBody");

const responseMessage =
    document.getElementById("responseMessage");

const logoutButton =
    document.getElementById("logoutButton");


// Application Data
let allResponses = [];
let allSurveys = [];


// Initialize User
if (savedUser) {
    userName.textContent = savedUser.name || "User";

    userAvatar.textContent =
        savedUser.name?.charAt(0).toUpperCase() || "U";
}


// Current Year
document.getElementById("currentYear").textContent =
    new Date().getFullYear();


// Message Function
function showMessage(message, type = "danger") {
    responseMessage.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show">
            ${message}
            <button type="button" class="btn-close"
                data-bs-dismiss="alert"></button>
        </div>
    `;
}


// Escape HTML
function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// Format Date
function formatDate(date) {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


// Load Surveys
async function loadSurveys() {
    try {
        const response = await FormoraAPI.get("/surveys");

        allSurveys = Array.isArray(response.data)
            ? response.data
            : response.data?.surveys || [];

        surveySelect.innerHTML =
            '<option value="all">All Surveys</option>';

        allSurveys.forEach(survey => {
            surveySelect.innerHTML += `
                <option value="${escapeHTML(survey._id)}">
                    ${escapeHTML(survey.title)}
                </option>
            `;
        });

    } catch (error) {
        console.error("Survey Loading Error:", error);
        showMessage("Unable to load your surveys.");
    }
}


// Load Responses
async function loadResponses() {
    try {
        responsesTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-5">
                    Loading responses...
                </td>
            </tr>
        `;

        const responsePromises = allSurveys.map(async survey => {
            try {
                const result = await FormoraAPI.get(
                    `/responses/${survey._id}`
                );

                const responses = Array.isArray(result.data)
                    ? result.data
                    : result.data?.responses || [];

                return responses.map(item => ({
                    ...item,
                    surveyTitle: survey.title,
                    surveyId: survey._id
                }));

            } catch (error) {
                console.error(
                    `Responses Error for ${survey.title}:`,
                    error.message
                );

                return [];
            }
        });

        const results = await Promise.all(responsePromises);

        allResponses = results.flat();

        allResponses.sort((a, b) =>
            new Date(b.submittedAt) - new Date(a.submittedAt)
        );

        updateStatistics();
        renderResponses();

    } catch (error) {
        console.error("Response Loading Error:", error);

        responsesTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-5">
                    Unable to load responses.
                </td>
            </tr>
        `;

        showMessage("Unable to retrieve survey responses.");
    }
}


// Update Statistics
function updateStatistics() {

    totalResponsesElement.textContent =
        allResponses.length;

    const surveysWithResponses = new Set(
        allResponses.map(response => response.surveyId)
    );

    surveysWithResponsesElement.textContent =
        surveysWithResponses.size;

    const sevenDaysAgo = new Date();

    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentCount = allResponses.filter(response =>
        new Date(response.submittedAt) >= sevenDaysAgo
    ).length;

    latestResponsesElement.textContent = recentCount;
}


// Render Responses
function renderResponses() {

    const selectedSurvey = surveySelect.value;
    const searchTerm = responseSearch.value.toLowerCase();

    let filteredResponses = allResponses.filter(response => {

        const matchesSurvey =
            selectedSurvey === "all" ||
            response.surveyId === selectedSurvey;

        const matchesSearch =
            response.surveyTitle.toLowerCase().includes(searchTerm) ||
            String(response._id).toLowerCase().includes(searchTerm);

        return matchesSurvey && matchesSearch;
    });


    if (filteredResponses.length === 0) {

        responsesTableBody.innerHTML = `
            <tr>
                <td colspan="5">
                    <div class="response-empty">
                        <i class="bi bi-inbox"></i>
                        <h4>No Responses Found</h4>
                        <p>
                            Responses submitted to your surveys
                            will appear here.
                        </p>
                    </div>
                </td>
            </tr>
        `;

        return;
    }


    responsesTableBody.innerHTML =
        filteredResponses.map(response => {

            const respondentName = response.respondent?.name ||
                "Anonymous";

            const initial =
                respondentName.charAt(0).toUpperCase();

            return `
                <tr>

                    <td>
                        <span class="respondent-avatar">
                            ${escapeHTML(initial)}
                        </span>

                        ${escapeHTML(respondentName)}
                    </td>

                    <td>
                        ${escapeHTML(response.surveyTitle)}
                    </td>

                    <td>
                        ${formatDate(response.submittedAt)}
                    </td>

                    <td>
                        #${escapeHTML(response._id)}
                    </td>

                    <td>
                        <button
                            class="response-view-btn"
                            onclick="viewResponse('${escapeHTML(response._id)}')">

                            <i class="bi bi-eye"></i>
                            View

                        </button>
                    </td>

                </tr>
            `;

        }).join("");
}


// View Response

// =========================================
// VIEW INDIVIDUAL RESPONSE
// =========================================

window.viewResponse = function(responseId) {

    // Find the selected response
    const response = allResponses.find(
        item => String(item._id) === String(responseId)
    );

    if (!response) {
        showMessage("Response not found.");
        return;
    }

    // Find the original survey
    const survey = allSurveys.find(
        item => String(item._id) === String(response.surveyId)
    );

    // Respondent information
    const respondentName =
        response.respondent?.name || "Anonymous";

    const respondentEmail =
        response.respondent?.email || "Not provided";

    // Submitted answers
    const answers = response.answers || [];

    // Get HTML elements
    const detailsView =
        document.getElementById("responseDetailsView");

    const detailsContent =
        document.getElementById("responseDetailsContent");

    // Hide the existing dashboard sections
    document.querySelector(".response-stats").hidden = true;
    document.querySelector(".response-toolbar").hidden = true;
    document.querySelector(".responses-table-card").hidden = true;

    // Display response details section
    detailsView.hidden = false;

    // Generate all question and answer cards
    const answersHTML = answers.map((item, index) => {

        // Match the submitted answer to its original question
        const question = survey?.questions?.find(
            q => String(q._id) === String(item.questionId)
        );

        const questionText =
            question?.questionText || `Question ${index + 1}`;

        const questionType =
            question?.questionType || "Answer";

        const answer = item.answer;

        let answerHTML = "";

        // Empty answer
        if (
            answer === null ||
            answer === undefined ||
            answer === ""
        ) {

            answerHTML = `
                <div class="response-no-answer">
                    No answer provided
                </div>
            `;

        }

        // Checkbox answers
        else if (Array.isArray(answer)) {

            answerHTML = `
                <div class="response-answer-chips">

                    ${answer.map(value => `
                        <span class="response-answer-chip">
                            ${escapeHTML(value)}
                        </span>
                    `).join("")}

                </div>
            `;

        }

        // Rating answers
        else if (questionType === "rating") {

            const rating = Number(answer);

            answerHTML = `
                <div class="response-rating">

                    <span class="rating-number">
                        ${escapeHTML(answer)} / 5
                    </span>

                    <span class="rating-stars">

                        ${[1, 2, 3, 4, 5].map(number => `
                            <i class="bi bi-star-fill ${number <= rating ? "active" : ""}"></i>
                        `).join("")}

                    </span>

                </div>
            `;

        }

        // Yes / No answers
        else if (questionType === "yes-no") {

            const isYes =
                String(answer).toLowerCase() === "yes";

            answerHTML = `
                <span class="response-yes-no ${isYes ? "answer-yes" : "answer-no"}">

                    <i class="bi ${isYes ? "bi-check-circle-fill" : "bi-x-circle-fill"}"></i>

                    ${escapeHTML(answer)}

                </span>
            `;

        }

        // Text, multiple-choice, dropdown and other answers
        else {

            answerHTML = `
                <div class="response-answer-text">

                    ${escapeHTML(
                        typeof answer === "object"
                            ? JSON.stringify(answer)
                            : answer
                    ).replace(/\n/g, "<br>")}

                </div>
            `;

        }

        // Return one question card
        return `
            <article class="response-question-card">

                <div class="response-question-heading">

                    <span class="response-question-number">
                        ${String(index + 1).padStart(2, "0")}
                    </span>

                    <div>

                        <h3>
                            ${escapeHTML(questionText)}
                        </h3>

                        <span class="response-question-type">
                            ${escapeHTML(questionType.replace(/-/g, " "))}
                        </span>

                    </div>

                </div>

                <div class="response-answer-area">

                    <span class="response-answer-label">
                        RESPONDENT'S ANSWER
                    </span>

                    ${answerHTML}

                </div>

            </article>
        `;

    }).join("");


    // Display the complete response details
    detailsContent.innerHTML = `

        <!-- RESPONSE SUMMARY -->

        <div class="response-summary-card">

            <div class="response-summary-header">

                <div class="response-summary-icon">
                    <i class="bi bi-clipboard-check"></i>
                </div>

                <div>

                    <span class="response-summary-label">
                        SURVEY SUBMISSION
                    </span>

                    <h3>
                        ${escapeHTML(response.surveyTitle)}
                    </h3>

                </div>

                <span class="response-submitted-badge">
                    <i class="bi bi-check-circle-fill"></i>
                    Submitted
                </span>

            </div>


            <!-- RESPONDENT INFORMATION -->

            <div class="response-summary-info">

                <div class="response-info-item">

                    <i class="bi bi-person-circle"></i>

                    <div>
                        <span>RESPONDENT</span>
                        <strong>${escapeHTML(respondentName)}</strong>
                    </div>

                </div>


                <div class="response-info-item">

                    <i class="bi bi-envelope"></i>

                    <div>
                        <span>EMAIL</span>
                        <strong>${escapeHTML(respondentEmail)}</strong>
                    </div>

                </div>


                <div class="response-info-item">

                    <i class="bi bi-calendar-check"></i>

                    <div>
                        <span>SUBMITTED ON</span>
                        <strong>${escapeHTML(formatDate(response.submittedAt))}</strong>
                    </div>

                </div>


                <div class="response-info-item">

                    <i class="bi bi-list-check"></i>

                    <div>
                        <span>ANSWERED QUESTIONS</span>
                        <strong>${answers.length}</strong>
                    </div>

                </div>

            </div>


            <!-- SUBMISSION ID -->

            <div class="response-submission-id">
                Submission ID: #${escapeHTML(response._id)}
            </div>

        </div>


        <!-- QUESTIONS HEADING -->

        <div class="response-answers-heading">

            <div>

                <span>SUBMISSION BREAKDOWN</span>

                <h3>Questions & Answers</h3>

            </div>

            <span class="response-question-count">
                ${answers.length} Answers
            </span>

        </div>


        <!-- QUESTION CARDS -->

        <div class="response-questions-list">

            ${answersHTML || `
                <div class="response-no-answer">
                    No answers were found for this submission.
                </div>
            `}

        </div>

    `;

};


// =========================================
// BACK TO RESPONSES
// =========================================

window.backToResponses = function() {

    // Hide details interface
    document.getElementById("responseDetailsView").hidden = true;

    // Clear previous response details
    document.getElementById("responseDetailsContent").innerHTML = "";

    // Restore statistics
    document.querySelector(".response-stats").hidden = false;

    // Restore toolbar
    document.querySelector(".response-toolbar").hidden = false;

    // Restore responses table
    document.querySelector(".responses-table-card").hidden = false;

};


// Search
responseSearch.addEventListener("input", renderResponses);


// Filter
surveySelect.addEventListener("change", renderResponses);


// Logout
logoutButton.addEventListener("click", () => {

    localStorage.removeItem(APP_CONFIG.TOKEN_KEY);
    localStorage.removeItem(APP_CONFIG.USER_KEY);

    window.location.href = "login.html";

});


// Initialize Page
async function initializeResponsesPage() {

    await loadSurveys();

    await loadResponses();

}

initializeResponsesPage();