/* =====================================================
   FORMORA — EMAIL VERIFICATION MODULE
===================================================== */

const API_URL = "https://formora-backend-f231b.containers.snapdeploy.app/api";

const verificationForm = document.getElementById("verifyEmailForm");
const emailInput = document.getElementById("verificationEmail");
const otpInput = document.getElementById("verificationOTP");

const verifyButton = document.getElementById("verifyEmailBtn");
const resendButton = document.getElementById("resendOTPBtn");

const verificationMessage = document.getElementById("verificationMessage");


/* GET PENDING EMAIL */

const params = new URLSearchParams(window.location.search);

const pendingEmail =
    params.get("email") ||
    sessionStorage.getItem("pendingVerificationEmail");

if (pendingEmail) {
    emailInput.value = pendingEmail;
}


/* DISPLAY MESSAGE */

function showVerificationMessage(message, type = "error") {

    verificationMessage.textContent = message;
    verificationMessage.style.display = "block";

    if (type === "success") {
        verificationMessage.style.background = "#ecfdf5";
        verificationMessage.style.color = "#047857";
    } else {
        verificationMessage.style.background = "#fff1f2";
        verificationMessage.style.color = "#be123c";
    }
}


/* VERIFY EMAIL */

verificationForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = emailInput.value.trim();
    const otp = otpInput.value.trim();

    if (!email || !otp) {
        showVerificationMessage("Please enter your email and verification code.");
        return;
    }

    if (!/^\d{6}$/.test(otp)) {
        showVerificationMessage("Please enter a valid 6-digit code.");
        return;
    }

    verifyButton.disabled = true;
    verifyButton.textContent = "Verifying...";

    try {

        const response = await fetch(`${API_URL}/auth/verify-email`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, otp })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Email verification failed.");
        }

        showVerificationMessage(
            "Email verified successfully! Redirecting to login...",
            "success"
        );

        sessionStorage.removeItem("pendingVerificationEmail");

        setTimeout(() => {
            window.location.href = "login.html";
        }, 2000);

    } catch (error) {

        showVerificationMessage(error.message);

    } finally {

        verifyButton.disabled = false;
        verifyButton.textContent = "Verify Email";

    }

});


/* RESEND VERIFICATION CODE */

resendButton.addEventListener("click", async () => {

    const email = emailInput.value.trim();

    if (!email) {
        showVerificationMessage("Please enter your email address.");
        return;
    }

    resendButton.disabled = true;
    resendButton.textContent = "Sending...";

    try {

        const response = await fetch(`${API_URL}/auth/resend-verification`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email })
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to resend verification code.");
        }

        showVerificationMessage(
            result.message || "A new verification code has been sent.",
            "success"
        );

    } catch (error) {

        showVerificationMessage(error.message);

    } finally {

        resendButton.disabled = false;
        resendButton.textContent = "Resend Verification Code";

    }

});


/* ALLOW ONLY NUMBERS IN OTP */

otpInput.addEventListener("input", () => {
    otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 6);
});