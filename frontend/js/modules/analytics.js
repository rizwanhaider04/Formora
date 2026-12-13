
/* =====================================================
   FORMORA — ANALYTICS MODULE
===================================================== */

// AUTHENTICATION
const token = localStorage.getItem(APP_CONFIG.TOKEN_KEY);

const savedUser = JSON.parse(
    localStorage.getItem(APP_CONFIG.USER_KEY) || "null"
);

if (!token || !savedUser) {
    window.location.href = "login.html";
}

// DOM ELEMENTS
const userName = document.getElementById("userName");
const userAvatar = document.getElementById("userAvatar");

const surveySelect = document.getElementById("surveySelect");

const totalResponsesElement =
    document.getElementById("totalResponses");

const totalQuestionsElement =
    document.getElementById("totalQuestions");

const latestResponseElement =
    document.getElementById("latestResponse");

const analyticsMessage =
    document.getElementById("analyticsMessage");

const questionInsights =
    document.getElementById("questionInsights");

const logoutButton =
    document.getElementById("logoutButton");

// FOOTER
document.getElementById("currentYear").textContent =
    new Date().getFullYear();

// USER INFORMATION
if (savedUser) {
    userName.textContent = savedUser.name || "User";

    userAvatar.textContent =
        savedUser.name?.charAt(0).toUpperCase() || "U";
}

// CHART VARIABLES
let questionTypeChart = null;
let questionCharts = [];

let currentSurvey = null;
let currentQuestionAnalytics = [];

// PROFESSIONAL MULTICOLOR ANALYTICS PALETTE

const chartColors = [
    "#2878D0", // Royal Blue
    "#E69A32", // Orange
    "#8B5CF6", // Purple
    "#E05270", // Rose
    "#16A6A0", // Teal
    "#D2A62B", // Gold
    "#64748B", // Slate
    "#D46B35"  // Coral
];

// Different palette combinations for individual questions

const questionPalettes = [
    ["#2878D0", "#E69A32", "#8B5CF6", "#E05270", "#16A6A0", "#D2A62B"],
    ["#0F766E", "#F97316", "#6366F1", "#EC4899", "#84CC16", "#A855F7"],
    ["#1D4ED8", "#DC2626", "#059669", "#D97706", "#9333EA", "#0891B2"],
    ["#7C3AED", "#0891B2", "#EA580C", "#16A34A", "#DB2777", "#475569"],
    ["#2563EB", "#C026D3", "#65A30D", "#EA580C", "#0D9488", "#B91C1C"]
];

function getQuestionPalette(index) {
    return questionPalettes[index % questionPalettes.length];
}

// MESSAGE FUNCTION
function showMessage(message, type = "danger") {
    analyticsMessage.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show">
            ${escapeHTML(message)}
            <button type="button" class="btn-close"
                data-bs-dismiss="alert"></button>
        </div>
    `;
}

// HTML SECURITY
function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// CLEAR GENERATED CHARTS
function destroyQuestionCharts() {
    questionCharts.forEach(chart => chart.destroy());
    questionCharts = [];
}

// LOAD USER SURVEYS
async function loadSurveys() {
    try {
        const result = await FormoraAPI.get("/surveys");

        const surveys = Array.isArray(result.data)
            ? result.data
            : result.data?.surveys || [];

        surveySelect.innerHTML =
            '<option value="">Select a Survey</option>';

        surveys.forEach(survey => {
            surveySelect.innerHTML += `
                <option value="${escapeHTML(survey._id)}">
                    ${escapeHTML(survey.title)}
                </option>
            `;
        });

        if (surveys.length === 0) {
            showMessage(
                "You have not created any surveys yet.",
                "info"
            );
        }

    } catch (error) {
        console.error("Survey Loading Error:", error);
        showMessage("Unable to load your surveys.");
    }
}

// LOAD SELECTED SURVEY ANALYTICS
async function loadAnalytics(surveyId) {
    if (!surveyId) return;

    destroyQuestionCharts();

    questionInsights.innerHTML = `
        <div class="analytics-empty">
            <p>Loading question analytics...</p>
        </div>
    `;

    try {
        const [surveyResult, analyticsResult] =
            await Promise.all([
                FormoraAPI.get(`/surveys/${surveyId}`),
                FormoraAPI.get(`/analytics/${surveyId}`)
            ]);

        currentSurvey =
            surveyResult.data?.survey || surveyResult.data;

        const analytics =
            analyticsResult.data?.analytics ||
            analyticsResult.data;

        currentQuestionAnalytics =
            analytics?.questionAnalytics || [];

        updateStatistics(analytics);

        renderQuestionTypeChart(currentSurvey);

        renderQuestionInsights(currentQuestionAnalytics);

    } catch (error) {
        console.error("Analytics Loading Error:", error);

        questionInsights.innerHTML = `
            <div class="analytics-empty">
                <i class="bi bi-exclamation-circle"></i>
                <p>Unable to load analytics for this survey.</p>
            </div>
        `;

        showMessage(
            error.message || "Unable to retrieve analytics."
        );
    }
}

// UPDATE STATISTICS
function updateStatistics(analytics) {
    const responses = analytics?.responses || [];

    totalResponsesElement.textContent =
        analytics?.totalResponses ?? responses.length;

    totalQuestionsElement.textContent =
        currentSurvey?.questions?.length || 0;

    if (responses.length > 0) {
        const latest = responses.reduce((newest, item) =>
            new Date(item.submittedAt) >
            new Date(newest.submittedAt)
                ? item
                : newest
        );

        latestResponseElement.textContent =
            new Date(latest.submittedAt).toLocaleDateString(
                "en-US",
                {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                }
            );
    } else {
        latestResponseElement.textContent = "N/A";
    }
}

// QUESTION TYPE CHART
function renderQuestionTypeChart(survey) {
    const questions = survey?.questions || [];

    const counts = {};

    questions.forEach(question => {
        const type = question.questionType || "other";

        counts[type] = (counts[type] || 0) + 1;
    });

    const canvas =
        document.getElementById("questionTypeChart");

    if (!canvas) return;

    if (questionTypeChart) {
        questionTypeChart.destroy();
    }

    questionTypeChart = new Chart(
        canvas.getContext("2d"),
        {
            type: "doughnut",

            data: {
                labels: Object.keys(counts).map(type =>
                    type.replace("-", " ").replace(
                        /\b\w/g,
                        letter => letter.toUpperCase()
                    )
                ),

                datasets: [{
                    data: Object.values(counts),

                    backgroundColor: Object.keys(counts).map(
    (_, index) =>
        chartColors[index % chartColors.length]
),

                    borderWidth: 3,
                    borderColor: "#ffffff"
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "65%",

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        }
    );
}

// QUESTION TYPE LABEL
function getQuestionTypeLabel(type) {
    return String(type || "other")
        .replace(/-/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

// CALCULATE PERCENTAGE
function calculatePercentage(count, total) {
    if (!total) return 0;

    return (Number(count || 0) / total) * 100;
}

// RENDER QUESTION INSIGHTS
function renderQuestionInsights(questionAnalytics) {

    destroyQuestionCharts();

    if (!questionAnalytics.length) {
        questionInsights.innerHTML = `
            <div class="analytics-empty">
                <i class="bi bi-bar-chart"></i>
                <p>No question insights available yet.</p>
            </div>
        `;
        return;
    }

    // Separate chart-based questions and text questions
    const chartQuestions = questionAnalytics.filter(item =>
        item.questionType !== "text"
    );

    const textQuestions = questionAnalytics.filter(item =>
        item.questionType === "text"
    );

    // Chart-based questions first, text questions last
    const sortedQuestions = [
        ...chartQuestions,
        ...textQuestions
    ];

    questionInsights.innerHTML = sortedQuestions.map(
        (item, index) => {

            const originalIndex =
                questionAnalytics.indexOf(item);

            const questionNumber = originalIndex + 1;

            const isText = item.questionType === "text";

            const isRating =
                item.questionType === "rating";

            const chartId = `questionChart_${index}`;

            const totalAnswers =
                Number(item.totalAnswers) || 0;

            // TEXT QUESTION CARD
            if (isText) {
                const answers = item.answers || [];

                return `
                    <article class="question-insight-card text-insight-card">

                        <div class="question-insight-header">
                            <div>
                                <span class="question-number">
                                    QUESTION ${questionNumber}
                                </span>

                                <h3>
                                    ${escapeHTML(item.question)}
                                </h3>

                                <span class="question-type-badge">
                                    ${getQuestionTypeLabel(item.questionType)}
                                </span>
                            </div>

                            <span class="question-answer-count">
                                ${answers.length} responses
                            </span>
                        </div>

                        <div class="written-responses-list">

                            ${
                                answers.length
                                    ? answers.map((answer, i) => `
                                        <div class="written-response-item">
                                            <span>Response ${i + 1}</span>
                                            <p>${escapeHTML(answer)}</p>
                                        </div>
                                    `).join("")
                                    : `
                                        <div class="analytics-empty">
                                            <p>No written responses yet.</p>
                                        </div>
                                    `
                            }

                        </div>

                    </article>
                `;
            }

            // RATING QUESTION DATA
            const chartData = isRating
                ? (item.ratingDistribution || [])
                : (item.optionAnalytics || []);

            const labels = chartData.map(entry =>
                isRating
                    ? `${entry.rating} Star(s)`
                    : entry.option
            );

            const values = chartData.map(entry =>
                Number(entry.count) || 0
            );

            const total = values.reduce(
                (sum, value) => sum + value,
                0
            );

            // CHART QUESTION CARD
            return `
                <article class="question-insight-card">

                    <div class="question-insight-header">

                        <div>
                            <span class="question-number">
                                QUESTION ${questionNumber}
                            </span>

                            <h3>
                                ${escapeHTML(item.question)}
                            </h3>

                            <span class="question-type-badge">
                                ${getQuestionTypeLabel(item.questionType)}
                            </span>
                        </div>

                        <span class="question-answer-count">
                            ${totalAnswers} answers
                        </span>

                    </div>

                    ${
                        total > 0
                            ? `
                                <div class="question-chart-layout">

                                    <div class="question-doughnut-wrapper">
                                        <canvas id="${chartId}"></canvas>
                                    </div>

                                    <div class="question-chart-legend">

                                        ${chartData.map((entry, i) => {
                                            const count =
                                                Number(entry.count) || 0;

                                            const percentage =
                                                Number.isFinite(
                                                    Number(entry.percentage)
                                                ) &&
                                                entry.percentage !== null &&
                                                entry.percentage !== ""
                                                    ? Number(entry.percentage)
                                                    : calculatePercentage(
                                                        count,
                                                        total
                                                    );

                                            const label = isRating
                                                ? `${entry.rating} Star(s)`
                                                : entry.option;

                                            return `
                                                <div class="question-legend-item">

                                                    <div class="question-legend-label">
                                                        <span
                                                            class="question-legend-dot"
                                                            style="background:${chartColors[i % chartColors.length]}">
                                                        </span>

                                                        <span>
                                                            ${escapeHTML(label)}
                                                        </span>
                                                    </div>

                                                    <strong class="question-answer-stat">
    <span class="answer-count">
        ${count} responses
    </span>

    <span class="answer-percentage">
        ${percentage.toFixed(1)}%
    </span>
</strong>

                                                </div>
                                            `;
                                        }).join("")}

                                    </div>

                                </div>
                            `
                            : `
                                <div class="analytics-empty">
                                    <p>No responses have been submitted for this question yet.</p>
                                </div>
                            `
                    }

                </article>
            `;
        }
    ).join("");

    // CREATE INDIVIDUAL DOUGHNUT CHARTS
    sortedQuestions.forEach((item, index) => {

        if (item.questionType === "text") return;

        const isRating =
            item.questionType === "rating";

        const data = isRating
            ? (item.ratingDistribution || [])
            : (item.optionAnalytics || []);

        const values = data.map(entry =>
            Number(entry.count) || 0
        );

        const total = values.reduce(
            (sum, value) => sum + value,
            0
        );

        if (total === 0) return;

        const canvas = document.getElementById(
            `questionChart_${index}`
        );

        if (!canvas) return;

        const labels = data.map(entry =>
            isRating
                ? `${entry.rating} Star(s)`
                : entry.option
        );

        const chart = new Chart(
            canvas.getContext("2d"),
            {
                type: "doughnut",

                data: {
                    labels,

                    datasets: [{
                        data: values,

                        backgroundColor: labels.map(
    (_, i) => {
        const palette = getQuestionPalette(index);
        return palette[i % palette.length];
    }
),

                        borderColor: "#ffffff",
                        borderWidth: 3,
                        hoverOffset: 7
                    }]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "66%",

                    plugins: {
                        legend: {
                            display: false
                        },

                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const count = context.raw;

                                    const percentage =
                                        calculatePercentage(
                                            count,
                                            total
                                        );

                                    return `${context.label}: ${count} (${percentage.toFixed(1)}%)`;
                                }
                            }
                        }
                    }
                }
            }
        );

        questionCharts.push(chart);
    });
}

// SURVEY SELECTION
surveySelect.addEventListener("change", event => {
    const surveyId = event.target.value;

    if (surveyId) {
        analyticsMessage.innerHTML = "";
        loadAnalytics(surveyId);

    } else {
        currentSurvey = null;
        currentQuestionAnalytics = [];

        destroyQuestionCharts();

        if (questionTypeChart) {
            questionTypeChart.destroy();
            questionTypeChart = null;
        }

        totalResponsesElement.textContent = "0";
        totalQuestionsElement.textContent = "0";
        latestResponseElement.textContent = "N/A";

        questionInsights.innerHTML = `
            <div class="analytics-empty">
                <i class="bi bi-bar-chart"></i>
                <p>Select a survey to explore its question analytics.</p>
            </div>
        `;
    }
});

// LOGOUT
logoutButton.addEventListener("click", () => {
    localStorage.removeItem(APP_CONFIG.TOKEN_KEY);
    localStorage.removeItem(APP_CONFIG.USER_KEY);

    window.location.href = "login.html";
});

// INITIALIZE
async function initializeAnalytics() {
    await loadSurveys();
}

initializeAnalytics();
