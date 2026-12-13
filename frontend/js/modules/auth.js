/* =====================================================
   FORMORA — AUTHENTICATION MODULE
===================================================== */


/* DISPLAY MESSAGES */

function showAuthMessage(element, message, type = "error") {

    if (!element) return;

    element.textContent = message;
    element.style.display = "block";

    if (type === "success") {

        element.style.background = "#ecfdf5";
        element.style.color = "#047857";

    } else {

        element.style.background = "#fff1f2";
        element.style.color = "#be123c";

    }

}


/* HIDE MESSAGES */

function hideAuthMessage(element) {

    if (!element) return;

    element.style.display = "none";
    element.textContent = "";

}

/* EMAIL FORMAT VALIDATION */

function isValidEmail(email) {

    const emailPattern =
        /^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+$/;

    return emailPattern.test(email);

}


/* SAVE AUTHENTICATION DATA */

function saveAuthData(response) {

    const result = response.data || response;

    if (!result.token || !result.user) {
        throw new Error("Invalid authentication response from server.");
    }

    localStorage.setItem(
        window.APP_CONFIG.TOKEN_KEY,
        result.token
    );

    localStorage.setItem(
        window.APP_CONFIG.USER_KEY,
        JSON.stringify(result.user)
    );

}


/* PASSWORD VISIBILITY */

function setupPasswordToggle(buttonId, inputId) {

    const button = document.getElementById(buttonId);
    const input = document.getElementById(inputId);

    if (!button || !input) return;

    button.addEventListener("click", () => {

        const isPassword = input.type === "password";

        input.type = isPassword ? "text" : "password";

        button.innerHTML = isPassword
            ? '<i class="bi bi-eye-slash"></i>'
            : '<i class="bi bi-eye"></i>';

        button.setAttribute(
            "aria-label",
            isPassword ? "Hide password" : "Show password"
        );

    });

}


/* LOGIN FUNCTIONALITY */

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    const loginMessage = document.getElementById("loginMessage");
    const loginButton = document.getElementById("loginButton");

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        hideAuthMessage(loginMessage);

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        if (!email || !password) {

            showAuthMessage(
                loginMessage,
                "Please enter your email and password."
            );

            return;

        }

        loginButton.disabled = true;
        loginButton.innerHTML = '<span>Signing in...</span>';

        try {

            const response = await FormoraAPI.post(
                "/auth/login",
                {
                    email,
                    password
                }
            );

            saveAuthData(response);

            showAuthMessage(
                loginMessage,
                "Login successful! Redirecting...",
                "success"
            );

            setTimeout(() => {

                window.location.href = "dashboard.html";

            }, 800);

        } catch (error) {

            showAuthMessage(
                loginMessage,
                error.message
            );

            loginButton.disabled = false;
            loginButton.innerHTML =
                '<span>Sign In</span><i class="bi bi-arrow-right"></i>';

        }

    });

}


/* REGISTRATION FUNCTIONALITY */

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    const registerMessage = document.getElementById("registerMessage");
    const registerButton = document.getElementById("registerButton");

    registerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        hideAuthMessage(registerMessage);

        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword =
            document.getElementById("confirmPassword").value;

        const terms = document.getElementById("terms").checked;


        if (!name || !email || !password || !confirmPassword) {

            showAuthMessage(
                registerMessage,
                "Please complete all required fields."
            );

            return;

        }

if (!isValidEmail(email)) {

    showAuthMessage(
        registerMessage,
        "Please enter a valid email address, such as name@example.com."
    );

    return;

}


        if (password.length < 6) {

            showAuthMessage(
                registerMessage,
                "Password must contain at least 6 characters."
            );

            return;

        }

        if (password !== confirmPassword) {

            showAuthMessage(
                registerMessage,
                "Passwords do not match."
            );

            return;

        }

        if (!terms) {

            showAuthMessage(
                registerMessage,
                "Please accept the Terms of Service and Privacy Policy."
            );

            return;

        }


        registerButton.disabled = true;

        registerButton.innerHTML =
            '<span>Creating Account...</span>';


        try {

            const response = await FormoraAPI.post(
                "/auth/register",
                {
                    name,
                    email,
                    password
                }
            );

          sessionStorage.setItem("pendingVerificationEmail", email);

window.location.href = "verify-email.html";


        } catch (error) {

            showAuthMessage(
                registerMessage,
                error.message
            );

            registerButton.disabled = false;

            registerButton.innerHTML =
                '<span>Create Account</span><i class="bi bi-arrow-right"></i>';

        }

    });

}


/* INITIALIZE PASSWORD BUTTONS */

setupPasswordToggle("togglePassword", "password");

setupPasswordToggle("toggleConfirmPassword", "confirmPassword");