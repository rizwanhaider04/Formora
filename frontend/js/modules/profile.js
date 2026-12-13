// =====================================================
// FORMORA — USER PROFILE
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    const profileForm = document.getElementById("profileForm");
    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");
    const profileAccountRole = document.getElementById("profileAccountRole");

    const profileDisplayName = document.getElementById("profileDisplayName");
    const profileDisplayEmail = document.getElementById("profileDisplayEmail");
    const profileRole = document.getElementById("profileRole");
    const profileAccountType = document.getElementById("profileAccountType");

    const profilePicture = document.getElementById("profilePicture");
    const profileImageInput = document.getElementById("profileImageInput");

    const userAvatar = document.getElementById("userAvatar");
    const userName = document.getElementById("userName");

    const profileMessage = document.getElementById("profileMessage");
    const saveProfileButton = document.getElementById("saveProfileButton");
    const logoutButton = document.getElementById("logoutButton");

    const token = localStorage.getItem(window.APP_CONFIG.TOKEN_KEY);

    // Check Authentication
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    // Show Message
    function showMessage(message, type) {
        profileMessage.textContent = message;
        profileMessage.className = `alert alert-${type}`;
        profileMessage.classList.remove("d-none");
    }

    // Load User Profile
    async function loadProfile() {
        try {
            const result = await FormoraAPI.get("/auth/me");

            const user = result.data.user;

            // Form Information
            profileName.value = user.name;
            profileEmail.value = user.email;
            profileAccountRole.value = user.role;

            // Profile Information
            profileDisplayName.textContent = user.name;
            profileDisplayEmail.textContent = user.email;
            profileRole.textContent = user.role;
            profileAccountType.textContent =
                user.role === "admin" ? "Administrator" : "Standard User";

            // Header Information
            userName.textContent = user.name;
            userAvatar.textContent = user.name.charAt(0).toUpperCase();

            // Profile Picture
            if (user.profilePicture) {

    const imageURL =
        window.APP_CONFIG.API_BASE_URL.replace(/\/api$/, "") +
        user.profilePicture;

    profilePicture.src = imageURL;
    profilePicture.style.display = "block";

} else {

    profilePicture.style.display = "none";

}

            // Update Local Storage
            localStorage.setItem(
                window.APP_CONFIG.USER_KEY,
                JSON.stringify(user)
            );

        } catch (error) {
            console.error("Profile Loading Error:", error);
            showMessage(error.message, "danger");
        }
    }

    // Update Profile
    profileForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = profileName.value.trim();

        if (!name) {
            showMessage("Please enter your name.", "warning");
            return;
        }

        try {
            saveProfileButton.disabled = true;
            saveProfileButton.innerHTML =
                '<span class="spinner-border spinner-border-sm me-2"></span>Saving...';

            const result = await FormoraAPI.put("/auth/profile", {
                name
            });

            const user = result.data.user;

            // Update Profile Display
            profileDisplayName.textContent = user.name;
            profileDisplayEmail.textContent = user.email;
            profileRole.textContent = user.role;

            // Update Header
            userName.textContent = user.name;
            userAvatar.textContent = user.name.charAt(0).toUpperCase();

            // Update Local Storage
            localStorage.setItem(
                window.APP_CONFIG.USER_KEY,
                JSON.stringify(user)
            );

            showMessage("Your profile has been updated successfully!", "success");

        } catch (error) {
            console.error("Profile Update Error:", error);
            showMessage(error.message, "danger");

        } finally {
            saveProfileButton.disabled = false;
            saveProfileButton.innerHTML =
                '<i class="bi bi-check-circle me-2"></i>Save Changes';
        }
    });

    // Profile Picture Preview
    // Upload Profile Picture
profileImageInput.addEventListener("change", async () => {

    const file = profileImageInput.files[0];

    if (!file) return;

    // Validate image type
    if (!file.type.startsWith("image/")) {
        showMessage(
            "Please select a valid image file.",
            "warning"
        );

        profileImageInput.value = "";
        return;
    }

    // Validate image size (2 MB)
    if (file.size > 2 * 1024 * 1024) {
        showMessage(
            "Image size must be less than 2 MB.",
            "warning"
        );

        profileImageInput.value = "";
        return;
    }

    const previousImage = profilePicture.src;

    // Show temporary preview
    const reader = new FileReader();

    reader.onload = (event) => {
        profilePicture.src = event.target.result;
    };

    reader.readAsDataURL(file);

    try {

        showMessage(
            "Uploading profile picture...",
            "info"
        );

        profileImageInput.disabled = true;

        const formData = new FormData();

        formData.append("profilePicture", file);

        const result = await FormoraAPI.put(
            "/auth/profile-picture",
            formData
        );

        const user = result.data.user;

        // Build image URL
        const imageURL =
            window.APP_CONFIG.API_BASE_URL.replace(/\/api$/, "") +
            user.profilePicture;
        console.log("Uploaded Image URL:", imageURL);
        // Display permanently uploaded image
        profilePicture.src = imageURL;

        // Update local user information
        localStorage.setItem(
            window.APP_CONFIG.USER_KEY,
            JSON.stringify(user)
        );

        showMessage(
            "Profile picture uploaded successfully!",
            "success"
        );

    } catch (error) {

        console.error("Profile Picture Upload Error:", error);

        profilePicture.src = previousImage;

        showMessage(
            error.message || "Profile picture upload failed.",
            "danger"
        );

    } finally {

        profileImageInput.disabled = false;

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

    // Initialize Profile
    loadProfile();

});