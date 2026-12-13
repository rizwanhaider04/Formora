// ==========================================
// FORMORA - DASHBOARD MODULE
// ==========================================


// Check Authentication
const token = localStorage.getItem(window.APP_CONFIG.TOKEN_KEY);
const savedUser = localStorage.getItem(window.APP_CONFIG.USER_KEY);


// Redirect if user is not logged in
if (!token || !savedUser) {
    window.location.href = "login.html";
}


// DOM Elements
const userNameElement = document.getElementById("userName");
const welcomeNameElement = document.getElementById("welcomeName");
const userAvatarElement = document.getElementById("userAvatar");

const totalSurveysElement = document.getElementById("totalSurveys");
const publishedSurveysElement = document.getElementById("publishedSurveys");
const draftSurveysElement = document.getElementById("draftSurveys");
const totalResponsesElement = document.getElementById("totalResponses");

const recentSurveysTable = document.getElementById("recentSurveysTable");


// Display User Information
function displayUserInformation() {

    try {

        const user = JSON.parse(savedUser);

        const fullName = user.name || "User";

        if (userNameElement) {
            userNameElement.textContent = fullName;
        }

        if (welcomeNameElement) {
            welcomeNameElement.textContent = fullName.split(" ")[0];
        }

        if (userAvatarElement) {
            userAvatarElement.textContent = fullName.charAt(0).toUpperCase();
        }

    } catch (error) {

        console.error("User information error:", error);

        localStorage.removeItem(window.APP_CONFIG.USER_KEY);
        localStorage.removeItem(window.APP_CONFIG.TOKEN_KEY);

        window.location.href = "login.html";
    }
}


// Format Date
function formatDate(date) {

    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}


// Display Recent Surveys
function displayRecentSurveys(surveys) {

    if (!recentSurveysTable) return;

    if (!surveys || surveys.length === 0) {

        recentSurveysTable.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-5">
                    <div style="color:#9297a8;">
                        <i class="bi bi-inbox" style="font-size:28px;"></i>
                        <p class="mt-2 mb-1 fw-bold">No surveys yet</p>
                        <small>Create your first survey to get started.</small>
                    </div>
                </td>
            </tr>
        `;

        return;
    }


    const recentSurveys = surveys.slice(0, 5);

    recentSurveysTable.innerHTML = recentSurveys.map(survey => {

        const status = survey.status || "draft";

        const statusColors = {
            published: "background:#e8f8f0;color:#24996b;",
            draft: "background:#f0edff;color:#715be8;",
            closed: "background:#fff0f0;color:#d95365;"
        };

        const statusStyle = statusColors[status] || statusColors.draft;

        const questionCount = survey.questions
            ? survey.questions.length
            : 0;

        return `
            <tr>
                <td>
                    <strong style="color:#252a43;">
                        ${escapeHTML(survey.title || "Untitled Survey")}
                    </strong>
                </td>

                <td>
                    <span style="${statusStyle} padding:6px 10px;border-radius:20px;font-size:10px;font-weight:700;text-transform:capitalize;">
                        ${escapeHTML(status)}
                    </span>
                </td>

                <td>${questionCount}</td>

                <td>${formatDate(survey.createdAt)}</td>

                <td>
                    <a href="edit-survey.html?id=${encodeURIComponent(survey._id)}"
                       style="color:#715be8;text-decoration:none;font-weight:700;">
                        <i class="bi bi-pencil-square"></i>
                    </a>
                </td>
            </tr>
        `;

    }).join("");

}


// Prevent HTML Injection
function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });
}


// Load Dashboard Statistics
async function loadDashboardData() {

    try {

        const response = await FormoraAPI.get("/surveys");

       const surveys = Array.isArray(response.data)
            ? response.data
            : response.data?.surveys || [];

        const totalSurveys = surveys.length;

        const publishedSurveys = surveys.filter(
            survey => survey.status === "published"
        ).length;

        const draftSurveys = surveys.filter(
            survey => survey.status === "draft"
        ).length;


        // Get Total Responses
        let totalResponses = 0;

        const responseCounts = await Promise.all(

            surveys.map(async survey => {

                try {

                    const result = await FormoraAPI.get(
                        `/analytics/${survey._id}`
                    );

                    return result.data?.totalResponses || 0;

                } catch (error) {

                    console.error(
                        `Analytics error for survey ${survey._id}:`,
                        error.message
                    );

                    return 0;
                }

            })

        );

        totalResponses = responseCounts.reduce(
            (total, count) => total + count,
            0
        );


        // Update Statistics
        totalSurveysElement.textContent = totalSurveys;

        publishedSurveysElement.textContent = publishedSurveys;

        draftSurveysElement.textContent = draftSurveys;

        totalResponsesElement.textContent = totalResponses;


        // Display Recent Surveys
        displayRecentSurveys(surveys);

    } catch (error) {

        console.error("Dashboard loading error:", error.message);

        if (recentSurveysTable) {

            recentSurveysTable.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center py-5 text-danger">
                        Unable to load surveys. Please refresh the page.
                    </td>
                </tr>
            `;
        }

        if (error.message.toLowerCase().includes("token")) {

            localStorage.removeItem(window.APP_CONFIG.TOKEN_KEY);
            localStorage.removeItem(window.APP_CONFIG.USER_KEY);

            window.location.href = "login.html";
        }

    }

}


// Logout Function
function logoutUser() {

    localStorage.removeItem(window.APP_CONFIG.TOKEN_KEY);

    localStorage.removeItem(window.APP_CONFIG.USER_KEY);

    window.location.href = "login.html";
}


// Logout Button
const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {

    logoutButton.addEventListener("click", logoutUser);

}


// Initialize Dashboard
displayUserInformation();

loadDashboardData();


// Current Year
const currentYearElement = document.getElementById("currentYear");

if (currentYearElement) {

    currentYearElement.textContent = new Date().getFullYear();

}