document.addEventListener("DOMContentLoaded", () => {

    // Authentication Check
    const token = localStorage.getItem(window.APP_CONFIG.TOKEN_KEY);
    const savedUser = localStorage.getItem(window.APP_CONFIG.USER_KEY);

    if (!token || !savedUser) {
        window.location.href = "login.html";
        return;
    }

    const user = JSON.parse(savedUser);

    // DOM Elements
    const userName = document.getElementById("userName");
    const userAvatar = document.getElementById("userAvatar");
    const surveysTableBody = document.getElementById("surveysTableBody");
    const surveySearch = document.getElementById("surveySearch");
    const surveyFilter = document.getElementById("surveyFilter");
    const surveyMessage = document.getElementById("surveyMessage");
    const logoutButton = document.getElementById("logoutButton");
    // Share Survey Elements
const shareSurveyLink = document.getElementById("shareSurveyLink");
const copySurveyLinkButton = document.getElementById("copySurveyLinkButton");
const shareLinkMessage = document.getElementById("shareLinkMessage");

const shareSurveyModalElement = document.getElementById("shareSurveyModal");
const shareSurveyModal = new bootstrap.Modal(shareSurveyModalElement);
    let allSurveys = [];

    // Display User Information
    userName.textContent = user.name;
    userAvatar.textContent = user.name.charAt(0).toUpperCase();

    document.getElementById("currentYear").textContent =
        new Date().getFullYear();

    // Show Message
    function showMessage(message, type = "success") {
        surveyMessage.innerHTML = `
            <div class="alert alert-${type}">
                ${message}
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
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-US", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    // Get Status
    function getStatus(survey) {
        return survey.status || (survey.isPublished ? "published" : "draft");
    }

    // Load Surveys
    async function loadSurveys() {
        try {
            const response = await FormoraAPI.get("/surveys");

            allSurveys = Array.isArray(response.data)
    ? response.data
    : response.data?.surveys || [];

            renderSurveys(allSurveys);

        } catch (error) {
            console.error("Loading Surveys Error:", error);

            surveysTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center py-5 text-danger">
                        Unable to load surveys. Please try again.
                    </td>
                </tr>
            `;
        }
    }

    // Render Surveys
    
// Render Surveys
function renderSurveys(surveys) {

    if (!surveys.length) {

        const selectedStatus = surveyFilter.value;
        const searchText = surveySearch.value.trim();

        let icon = "bi-clipboard-data";
        let title = "No surveys yet";
        let description = "Your survey workspace is ready. Create your first survey and start collecting valuable insights.";
        let buttonText = "Create Your First Survey";
        let showClearButton = false;

        if (searchText) {
            icon = "bi-search";
            title = "No matching surveys";
            description = "We couldn't find any surveys matching your search. Try another keyword or clear your search.";
            buttonText = "Clear Search";
            showClearButton = true;

        } else if (selectedStatus === "published") {
            icon = "bi-broadcast";
            title = "No published surveys yet";
            description = "You don't have any live surveys at the moment. Publish a survey to make it available to your audience.";
            buttonText = "Create a Survey";

        } else if (selectedStatus === "draft") {
            icon = "bi-file-earmark-text";
            title = "No draft surveys";
            description = "You don't have any surveys saved as drafts. Start creating a survey and save your progress.";
            buttonText = "Create a Survey";

        } else if (selectedStatus === "closed") {
            icon = "bi-archive";
            title = "No closed surveys";
            description = "There are no closed surveys in your workspace right now.";
            buttonText = "View All Surveys";
            showClearButton = true;
        }

        surveysTableBody.innerHTML = `
            <tr>
                <td colspan="5">
                    <div class="surveys-empty-state">

                        <div class="empty-state-visual">
                            <div class="empty-state-icon">
                                <i class="bi ${icon}"></i>
                            </div>
                            <span class="empty-decoration empty-decoration-one"></span>
                            <span class="empty-decoration empty-decoration-two"></span>
                        </div>

                        <div class="empty-state-content">
                            <span class="empty-state-label">
                                SURVEY WORKSPACE
                            </span>

                            <h3>${title}</h3>

                            <p>${description}</p>

                            <div class="empty-state-actions">
                                <a href="create-survey.html"
                                   class="empty-create-button"
                                   style="${showClearButton ? 'display:none;' : ''}">
                                    <i class="bi bi-plus-lg"></i>
                                    ${buttonText}
                                </a>

                                <button type="button"
                                        class="empty-clear-button"
                                        style="${showClearButton ? '' : 'display:none;'}"
                                        id="clearSurveyFilters">
                                    ${buttonText}
                                    <i class="bi bi-arrow-right"></i>
                                </button>
                            </div>
                        </div>

                        <div class="empty-state-footer">
                            <i class="bi bi-lightbulb"></i>
                            <span>Build your survey. Collect responses. Discover insights.</span>
                        </div>

                    </div>
                </td>
            </tr>
        `;

        const clearButton = document.getElementById("clearSurveyFilters");

        if (clearButton) {
            clearButton.addEventListener("click", () => {
                surveySearch.value = "";
                surveyFilter.value = "all";
                filterSurveys();
            });
        }

        return;
    }

    surveysTableBody.innerHTML = surveys.map(survey => {

        const status = getStatus(survey);

        return `
            <tr>
                <td>
                    <div class="survey-title-cell">
                        ${escapeHTML(survey.title)}
                    </div>

                    <div class="survey-description-cell">
                        ${escapeHTML(survey.description || "No description")}
                    </div>
                </td>

                <td>
                    <span class="survey-status status-${escapeHTML(status)}">
                        ${escapeHTML(status.charAt(0).toUpperCase() + status.slice(1))}
                    </span>
                </td>

                <td>${formatDate(survey.createdAt)}</td>

                <td>${survey.questions?.length || 0}</td>

                <td>
                    <div class="survey-actions">

                        <button class="survey-action-btn"
                            title="Preview"
                            onclick="previewSurvey('${survey._id}')">
                            <i class="bi bi-eye"></i>
                        </button>

                        ${status === "published" ? `
                            <button class="survey-action-btn"
                                title="Take Survey"
                                onclick="takeSurvey('${survey._id}')">
                                <i class="bi bi-box-arrow-up-right"></i>
                            </button>

                            <button class="survey-action-btn"
                                title="Share Survey"
                                onclick="shareSurvey('${survey._id}')">
                                <i class="bi bi-share"></i>
                            </button>
                        ` : ""}

                        <button class="survey-action-btn"
                            title="Edit"
                            onclick="editSurvey('${survey._id}')">
                            <i class="bi bi-pencil"></i>
                        </button>

                        <button class="survey-action-btn"
                            title="Delete"
                            onclick="deleteSurvey('${survey._id}')">
                            <i class="bi bi-trash"></i>
                        </button>

                    </div>
                </td>
            </tr>
        `;

    }).join("");
}


    // Search and Filter
    function filterSurveys() {

        const searchText = surveySearch.value.toLowerCase().trim();
        const selectedStatus = surveyFilter.value;

        const filteredSurveys = allSurveys.filter(survey => {

            const matchesSearch =
                survey.title.toLowerCase().includes(searchText) ||
                (survey.description || "").toLowerCase().includes(searchText);

            const matchesStatus =
                selectedStatus === "all" ||
                getStatus(survey) === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        renderSurveys(filteredSurveys);
    }

    surveySearch.addEventListener("input", filterSurveys);
    surveyFilter.addEventListener("change", filterSurveys);

    // Preview Survey
    window.previewSurvey = function (surveyId) {
        window.location.href =
            `survey-preview.html?id=${encodeURIComponent(surveyId)}`;
    };
    // Take Survey
window.takeSurvey = function (surveyId) {
    window.location.href =
        `take-survey.html?id=${encodeURIComponent(surveyId)}&source=my-surveys`;
};
    // Edit Survey
    window.editSurvey = function (surveyId) {
        window.location.href =
            `edit-survey.html?id=${encodeURIComponent(surveyId)}`;
    };

    // Delete Survey
    window.deleteSurvey = async function (surveyId) {

        const confirmed = confirm(
            "Are you sure you want to delete this survey? This action cannot be undone."
        );

        if (!confirmed) return;

        try {
            await FormoraAPI.delete(`/surveys/${surveyId}`);

            showMessage("Survey deleted successfully!");

            await loadSurveys();

        } catch (error) {
            console.error("Delete Survey Error:", error);
            showMessage(error.message || "Unable to delete survey.", "danger");
        }
    };

    // Logout
    logoutButton.addEventListener("click", event => {

        event.preventDefault();

        localStorage.removeItem(window.APP_CONFIG.TOKEN_KEY);
        localStorage.removeItem(window.APP_CONFIG.USER_KEY);

        window.location.href = "login.html";

    });

    // Initial Load
    loadSurveys();
// Share Survey
window.shareSurvey = function (surveyId) {
    const survey = allSurveys.find(item => item._id === surveyId);

    if (!survey || getStatus(survey) !== "published") {
        showMessage("Only published surveys can be shared.", "warning");
        return;
    }

    const publicUrl = new URL("take-survey.html", window.location.href);
    publicUrl.searchParams.set("id", surveyId);

    shareSurveyLink.value = publicUrl.toString();
    shareLinkMessage.textContent = "";

    shareSurveyModal.show();
};
// Copy Survey Link
copySurveyLinkButton.addEventListener("click", async function () {
    try {
        await navigator.clipboard.writeText(shareSurveyLink.value);

        shareLinkMessage.textContent = "Link copied successfully!";
        shareLinkMessage.className = "small mt-2 text-success";

    } catch (error) {
        shareSurveyLink.select();

        const copied = document.execCommand("copy");

        if (copied) {
            shareLinkMessage.textContent = "Link copied successfully!";
            shareLinkMessage.className = "small mt-2 text-success";
        } else {
            shareLinkMessage.textContent = "Unable to copy. Please copy the link manually.";
            shareLinkMessage.className = "small mt-2 text-danger";
        }
    }
});
});