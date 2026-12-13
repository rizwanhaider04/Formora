//const API_URL = "http://10.97.109.252:5000/api";
const API_URL = window.APP_CONFIG.API_BASE_URL;
const forgotPasswordForm = document.getElementById("forgotPasswordForm");
const forgotPasswordMessage = document.getElementById("forgotPasswordMessage");
const forgotPasswordButton = document.getElementById("forgotPasswordButton");


// DISPLAY MESSAGE

function showForgotPasswordMessage(message, type = "danger") {

    forgotPasswordMessage.textContent = message;

    forgotPasswordMessage.className = `alert alert-${type}`;

    forgotPasswordMessage.style.display = "block";

}


// SUBMIT FORGOT PASSWORD FORM

forgotPasswordForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    const email = document.getElementById("email").value.trim();

    forgotPasswordButton.disabled = true;
    forgotPasswordButton.textContent = "Sending...";

    forgotPasswordMessage.style.display = "none";

    try {

        const response = await fetch(`${API_URL}/auth/forgot-password`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email
            })

        });

        const data = await response.json();

        if (!response.ok) {

            showForgotPasswordMessage(
                data.message || "Something went wrong.",
                "danger"
            );

            return;

        }

        showForgotPasswordMessage(
            data.message,
            "success"
        );

        forgotPasswordForm.reset();

    } catch (error) {

        console.error("Forgot Password Error:", error);

        showForgotPasswordMessage(
            "Unable to connect to the server. Please try again.",
            "danger"
        );

    } finally {

        forgotPasswordButton.disabled = false;
        forgotPasswordButton.textContent = "Send Reset Link";

    }

});