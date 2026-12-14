const API_URL = "https://formora-backend-f231b.containers.snapdeploy.app/api";

const resetPasswordForm = document.getElementById("resetPasswordForm");
const resetPasswordMessage = document.getElementById("resetPasswordMessage");
const resetPasswordButton = document.getElementById("resetPasswordButton");


// GET RESET TOKEN FROM URL

const urlParams = new URLSearchParams(window.location.search);

const resetToken = urlParams.get("token");


// DISPLAY MESSAGE

function showResetPasswordMessage(message, type = "danger") {

    resetPasswordMessage.textContent = message;

    resetPasswordMessage.className = `alert alert-${type}`;

    resetPasswordMessage.style.display = "block";

}


// CHECK RESET TOKEN

if (!resetToken) {

    showResetPasswordMessage(
        "Invalid password reset link. Please request a new one.",
        "danger"
    );

    resetPasswordButton.disabled = true;

}


// SUBMIT RESET PASSWORD FORM

resetPasswordForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    if (!resetToken) {
        return;
    }

    const password = document.getElementById("password").value;

    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password.length < 6) {

        showResetPasswordMessage(
            "Password must contain at least 6 characters."
        );

        return;

    }

    if (password !== confirmPassword) {

        showResetPasswordMessage(
            "Passwords do not match."
        );

        return;

    }

    resetPasswordButton.disabled = true;
    resetPasswordButton.textContent = "Updating...";

    resetPasswordMessage.style.display = "none";

    try {

        const response = await fetch(`${API_URL}/auth/reset-password`, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                token: resetToken,
                password
            })

        });

        const data = await response.json();

        if (!response.ok) {

            showResetPasswordMessage(
                data.message || "Unable to reset password.",
                "danger"
            );

            return;

        }

        showResetPasswordMessage(
            data.message || "Password reset successfully.",
            "success"
        );

        resetPasswordForm.reset();

        setTimeout(() => {
            window.location.href = "login.html";
        }, 2500);

    } catch (error) {

        console.error("Reset Password Error:", error);

        showResetPasswordMessage(
            "Unable to connect to the server. Please try again."
        );

    } finally {

        resetPasswordButton.disabled = false;
        resetPasswordButton.textContent = "Reset Password";

    }

});