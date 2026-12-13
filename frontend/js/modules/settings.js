// =====================================================
// FORMORA — ACCOUNT SETTINGS
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    const settingsName = document.getElementById("settingsName");
    const settingsEmail = document.getElementById("settingsEmail");
    const settingsRole = document.getElementById("settingsRole");

    const passwordForm = document.getElementById("passwordForm");

    const currentPassword = document.getElementById("currentPassword");
    const newPassword = document.getElementById("newPassword");
    const confirmNewPassword = document.getElementById("confirmNewPassword");

    const changePasswordButton =
        document.getElementById("changePasswordButton");

    const settingsMessage =
        document.getElementById("settingsMessage");

    const userAvatar = document.getElementById("userAvatar");
const userAvatarFallback = document.getElementById("userAvatarFallback");
const userName = document.getElementById("userName");

    const logoutButton = document.getElementById("logoutButton");

    const token = localStorage.getItem(window.APP_CONFIG.TOKEN_KEY);

    // Authentication Check
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    // Display Notifications
    function showMessage(message, type) {
        settingsMessage.textContent = message;
        settingsMessage.className = `alert alert-${type}`;
        settingsMessage.classList.remove("d-none");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    // Load Account Information
    async function loadSettings() {
        try {
            const result = await FormoraAPI.get("/auth/me");

            const user = result.data.user;

            settingsName.value = user.name;
            settingsEmail.value = user.email;
            settingsRole.value = user.role;

            userName.textContent = user.name;

if (user.profilePicture) {

    const imageURL =
        window.APP_CONFIG.API_BASE_URL.replace(/\/api$/, "") +
        user.profilePicture;

    userAvatar.src = imageURL;
    userAvatar.style.display = "block";
    userAvatarFallback.style.display = "none";

} else {

    userAvatar.style.display = "none";
    userAvatarFallback.textContent =
        user.name.charAt(0).toUpperCase();

    userAvatarFallback.style.display = "flex";

}

            localStorage.setItem(
                window.APP_CONFIG.USER_KEY,
                JSON.stringify(user)
            );

        } catch (error) {
            console.error("Settings Loading Error:", error);

            showMessage(
                error.message || "Unable to load account information.",
                "danger"
            );
        }
    }

    // Change Password
    passwordForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const current = currentPassword.value;
        const newPass = newPassword.value;
        const confirmPass = confirmNewPassword.value;

        // Validate Passwords
        if (newPass.length < 6) {
            showMessage(
                "New password must contain at least 6 characters.",
                "warning"
            );
            return;
        }

        if (newPass !== confirmPass) {
            showMessage(
                "New password and confirmation do not match.",
                "warning"
            );
            return;
        }

        if (current === newPass) {
            showMessage(
                "New password must be different from the current password.",
                "warning"
            );
            return;
        }

        try {

            changePasswordButton.disabled = true;

            changePasswordButton.innerHTML = `
                <span class="spinner-border spinner-border-sm me-2"></span>
                Updating Password...
            `;

            const result = await FormoraAPI.put(
                "/auth/change-password",
                {
                    currentPassword: current,
                    newPassword: newPass
                }
            );

            showMessage(
                result.message || "Password changed successfully!",
                "success"
            );

            passwordForm.reset();

        } catch (error) {

            console.error("Password Change Error:", error);

            showMessage(
                error.message || "Unable to change password.",
                "danger"
            );

        } finally {

            changePasswordButton.disabled = false;

            changePasswordButton.innerHTML = `
                <i class="bi bi-lock me-2"></i>
                Change Password
            `;
        }
    });

    // Logout
    logoutButton.addEventListener("click", () => {

        localStorage.removeItem(window.APP_CONFIG.TOKEN_KEY);
        localStorage.removeItem(window.APP_CONFIG.USER_KEY);

        window.location.href = "login.html";
    });

    // Current Year
    document.getElementById("currentYear").textContent =
        new Date().getFullYear();

    // Initialize
    loadSettings();

});