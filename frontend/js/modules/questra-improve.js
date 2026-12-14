
/* =========================================
   QUESTRA — QUESTION IMPROVEMENT
========================================= */

function formatImprovedResult(text) {
    const escapeHTML = value =>
        value.replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);

    const lines = String(text)
        .replace(/\r/g, "")
        .split("\n");

    let html = "";
    let inList = false;

    lines.forEach(line => {
        const value = line.trim();

        if (!value) {
            if (inList) {
                html += "</ul>";
                inList = false;
            }
            return;
        }

        const content = escapeHTML(value).replace(
            /\*\*(.*?)\*\*/g,
            "<strong>$1</strong>"
        );

        if (/^###\s+/.test(value)) {
            if (inList) {
                html += "</ul>";
                inList = false;
            }
            html += `<h4>${escapeHTML(value.replace(/^###\s+/, ""))}</h4>`;
        }
        else if (/^##\s+/.test(value)) {
            if (inList) {
                html += "</ul>";
                inList = false;
            }
            html += `<h3>${escapeHTML(value.replace(/^##\s+/, ""))}</h3>`;
        }
        else if (/^#\s+/.test(value)) {
            if (inList) {
                html += "</ul>";
                inList = false;
            }
            html += `<h2>${escapeHTML(value.replace(/^#\s+/, ""))}</h2>`;
        }
        else if (/^[-*•]\s+/.test(value)) {
            if (!inList) {
                html += "<ul>";
                inList = true;
            }
            html += `<li>${content.replace(/^[-*•]\s+/, "")}</li>`;
        }
        else if (/^\d+[.)]\s+/.test(value)) {
            if (inList) {
                html += "</ul>";
                inList = false;
            }
            html += `<p class="questra-result-question">${content}</p>`;
        }
        else {
            if (inList) {
                html += "</ul>";
                inList = false;
            }
            html += `<p>${content}</p>`;
        }
    });

    if (inList) html += "</ul>";

    return html;
}

document.addEventListener("DOMContentLoaded", () => {

    const input = document.getElementById("questra-topic");
    const submit = document.getElementById("questra-submit");
    const result = document.getElementById("questra-result");
    const status = document.getElementById("questra-result-status");

    if (!input || !submit || !result) return;

    submit.addEventListener("click", async () => {

        const questions = input.value.trim();

        if (!questions) {
            result.textContent = "Please enter the questions you want QUESTRA to improve.";
            return;
        }

        const token = localStorage.getItem("formora_token");

        if (!token) {
            result.textContent = "Your session has expired. Please log in again.";
            return;
        }

        submit.disabled = true;
        submit.innerHTML = '<i class="bi bi-arrow-repeat"></i> Improving...';
        status.textContent = "QUESTRA is thinking...";
        result.textContent = "Reviewing grammar, clarity, ambiguity and question bias...";

        try {

            const response = await fetch(
                "https://formora-backend-f231b.containers.snapdeploy.app/api/questra/improve",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`
                    },
                    body: JSON.stringify({ questions })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to improve your questions.");
            }

            result.innerHTML = formatImprovedResult(data.data);
            status.textContent = "Improvements ready";

            if (window.questraSpeak) {
                window.questraSpeak("I have reviewed and improved your questions.");
            }

        } catch (error) {

            console.error("QUESTRA improvement error:", error);

            result.textContent = error.message || "Something went wrong. Please try again.";
            status.textContent = "Improvement failed";

        } finally {

            submit.disabled = false;
            submit.innerHTML = '<i class="bi bi-stars"></i> Improve Questions';

        }

    });

});
