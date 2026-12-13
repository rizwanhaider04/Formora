const generateResetToken = require("../utils/generateResetToken");
const crypto = require("crypto");
const generateOTP = require("../utils/generateOTP");
const sendEmail = require("../utils/sendEmail");
const fs = require("fs");
const path = require("path");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");
const apiResponse = require("../utils/apiResponse");

// Register User with Email Verification
const registerUser = async (req, res) => {
    try {

        const { name, email, password } = req.body;

        // Validate Required Fields
        if (!name || !email || !password) {
            return apiResponse(
                res,
                400,
                false,
                "Please provide all required fields."
            );
        }

// Validate Email Format
if (
    typeof email !== "string" ||
    !/^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+$/.test(email.trim())
) {
    return apiResponse(
        res,
        400,
        false,
        "Please provide a valid email address."
    );
}


        if (password.length < 6) {
            return apiResponse(
                res,
                400,
                false,
                "Password must be at least 6 characters."
            );
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check Existing Account
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return apiResponse(
                res,
                400,
                false,
                "Email is already registered."
            );
        }

        // Generate OTP
        const { otp, hashedOTP } = generateOTP();

        // Hash Password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create Unverified User
        const user = await User.create({

            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,

            isEmailVerified: false,

            emailVerificationOTP: hashedOTP,

            emailVerificationExpires:
                new Date(Date.now() + 10 * 60 * 1000)

        });

        try {

            // Send Verification Email
            await sendEmail(
                normalizedEmail,
                "Verify Your Formora Account",
                `
                    <div style="
                        font-family: Arial, sans-serif;
                        max-width: 500px;
                        margin: auto;
                        padding: 30px;
                        background: #f8fafc;
                        border-radius: 12px;
                    ">

                        <h2 style="color: #4f46e5;">
                            Welcome to Formora!
                        </h2>

                        <p>
                            Hello ${name.trim()},
                        </p>

                        <p>
                            Thank you for creating your Formora account.
                            Please use the verification code below:
                        </p>

                        <h1 style="
                            letter-spacing: 8px;
                            text-align: center;
                            color: #4f46e5;
                            background: white;
                            padding: 20px;
                            border-radius: 8px;
                        ">
                            ${otp}
                        </h1>

                        <p>
                            This verification code expires in
                            <strong>10 minutes</strong>.
                        </p>

                        <p>
                            If you did not create this account,
                            you can ignore this email.
                        </p>

                        <hr>

                        <p style="color: #64748b;">
                            Formora — Create. Collect. Understand.
                        </p>

                    </div>
                `
            );

        } catch (emailError) {

            // Remove account if email delivery fails
            await User.findByIdAndDelete(user._id);

            console.error(
                "Verification Email Error:",
                emailError.message
            );

            return apiResponse(
                res,
                500,
                false,
                "Unable to send verification email. Please try again."
            );
        }

        return apiResponse(
            res,
            201,
            true,
            "Registration successful. Verification code sent to your email.",
            {
                email: normalizedEmail
            }
        );

    } catch (error) {

        console.error("Registration Error:", error);

        return apiResponse(
            res,
            500,
            false,
            "Unable to register user."
        );
    }
};
// Verify User Email
const verifyEmail = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return apiResponse(
                res,
                400,
                false,
                "Email and verification code are required."
            );
        }

        if (!/^\d{6}$/.test(otp)) {
            return apiResponse(
                res,
                400,
                false,
                "Please enter a valid 6-digit verification code."
            );
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return apiResponse(res, 404, false, "User not found.");
        }

        if (user.isEmailVerified) {
            return apiResponse(
                res,
                400,
                false,
                "Email is already verified."
            );
        }

        if (
            !user.emailVerificationOTP ||
            !user.emailVerificationExpires ||
            user.emailVerificationExpires < Date.now()
        ) {
            return apiResponse(
                res,
                400,
                false,
                "Verification code has expired. Please request a new one."
            );
        }

        const hashedOTP = crypto
            .createHash("sha256")
            .update(otp)
            .digest("hex");

        if (hashedOTP !== user.emailVerificationOTP) {
            return apiResponse(
                res,
                400,
                false,
                "Invalid verification code."
            );
        }

        user.isEmailVerified = true;
        user.emailVerificationOTP = null;
        user.emailVerificationExpires = null;

        await user.save();

        return apiResponse(
            res,
            200,
            true,
            "Email verified successfully. You can now log in."
        );

    } catch (error) {
        console.error("Email Verification Error:", error);

        return apiResponse(
            res,
            500,
            false,
            "Unable to verify email."
        );
    }
};
// Resend Email Verification OTP
const resendVerificationOTP = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return apiResponse(
                res,
                400,
                false,
                "Email is required."
            );
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({ email: normalizedEmail });

        // Use a generic response if the account is missing or already verified.
        if (!user || user.isEmailVerified) {
            return apiResponse(
                res,
                200,
                true,
                "If your account requires verification, a new code will be sent."
            );
        }

        const { otp, hashedOTP } = generateOTP();

        user.emailVerificationOTP = hashedOTP;
        user.emailVerificationExpires = new Date(
            Date.now() + 10 * 60 * 1000
        );

        await user.save();

        try {
            await sendEmail(
                normalizedEmail,
                "Your Formora Verification Code",
                `
                    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 30px; background: #f8fafc; border-radius: 12px;">
                        <h2 style="color: #4f46e5;">Verify Your Formora Account</h2>
                        <p>Hello ${user.name},</p>
                        <p>Here is your new verification code:</p>
                        <h1 style="letter-spacing: 8px; text-align: center; color: #4f46e5; background: white; padding: 20px; border-radius: 8px;">
                            ${otp}
                        </h1>
                        <p>This code expires in <strong>10 minutes</strong>.</p>
                        <p style="color: #64748b;">Formora — Create. Collect. Understand.</p>
                    </div>
                `
            );
        } catch (emailError) {
            console.error("Resend Verification Email Error:", emailError.message);

            user.emailVerificationOTP = null;
            user.emailVerificationExpires = null;
            await user.save();

            return apiResponse(
                res,
                500,
                false,
                "Unable to send verification email. Please try again."
            );
        }

        return apiResponse(
            res,
            200,
            true,
            "A new verification code has been sent to your email."
        );

    } catch (error) {
        console.error("Resend OTP Error:", error);

        return apiResponse(
            res,
            500,
            false,
            "Unable to resend verification code."
        );
    }
};
// Login User
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return apiResponse(
                res, 400, false,
                "Please provide email and password."
            );
        }

        const user = await User.findOne({ email });

        if (!user) {
            return apiResponse(
                res, 401, false,
                "Invalid email or password."
            );
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return apiResponse(
                res, 401, false,
                "Invalid email or password."
            );
        }
        if (!user.isEmailVerified) {
    return apiResponse(
        res,
        403,
        false,
        "Please verify your email before logging in."
    );
}

        const token = generateToken(user._id);

        return apiResponse(res, 200, true, "Login successful.", {
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            },
            token
        });

    } catch (error) {
        return apiResponse(res, 500, false, error.message);
    }
};

// Get Logged-in User Profile
const getMyProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select("-password");

        if (!user) {
            return apiResponse(
                res, 404, false,
                "User not found."
            );
        }

        return apiResponse(
            res, 200, true,
            "Profile retrieved successfully.",
            { user }
        );

    } catch (error) {
        return apiResponse(res, 500, false, error.message);
    }
};

// Update User Profile
const updateProfile = async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || typeof name !== "string" || !name.trim()) {
            return apiResponse(
                res, 400, false,
                "Please provide a valid name."
            );
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { name: name.trim() },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return apiResponse(
                res, 404, false,
                "User not found."
            );
        }

        return apiResponse(
            res, 200, true,
            "Profile updated successfully.",
            { user }
        );

    } catch (error) {
        return apiResponse(res, 500, false, error.message);
    }
};
// Change User Password
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return apiResponse(
                res, 400, false,
                "Please provide both passwords."
            );
        }

        if (newPassword.length < 6) {
            return apiResponse(
                res, 400, false,
                "New password must be at least 6 characters."
            );
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return apiResponse(
                res, 404, false,
                "User not found."
            );
        }

        const isMatch = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isMatch) {
            return apiResponse(
                res, 401, false,
                "Current password is incorrect."
            );
        }

        const samePassword = await bcrypt.compare(
            newPassword,
            user.password
        );

        if (samePassword) {
            return apiResponse(
                res, 400, false,
                "New password must be different from the current password."
            );
        }

        user.password = await bcrypt.hash(newPassword, 10);

        await user.save();

        return apiResponse(
            res, 200, true,
            "Password changed successfully."
        );

    } catch (error) {
        return apiResponse(res, 500, false, error.message);
    }
};
// Upload Profile Picture
const uploadProfilePicture = async (req, res) => {
    try {
        console.log("PROFILE PICTURE REQUEST RECEIVED");
        console.log("Uploaded File:", req.file);
        if (!req.file) {
            return apiResponse(
                res,
                400,
                false,
                "Please select an image."
            );
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            fs.unlinkSync(req.file.path);

            return apiResponse(
                res,
                404,
                false,
                "User not found."
            );
        }

        // Save the new image path
        const oldPicture = user.profilePicture;

        user.profilePicture =
            `/uploads/profiles/${req.file.filename}`;

        await user.save();

        // Delete previous uploaded image
        if (oldPicture && oldPicture.startsWith("/uploads/profiles/")) {
            const oldImagePath = path.join(
                __dirname,
                "../../",
                oldPicture
            );

            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
            }
        }

        const updatedUser = await User.findById(
            req.user._id
        ).select("-password");

        return apiResponse(
            res,
            200,
            true,
            "Profile picture uploaded successfully.",
            { user: updatedUser }
        );

    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        return apiResponse(
            res,
            500,
            false,
            error.message
        );
    }
};
// FORGOT PASSWORD

const forgotPassword = async (req, res) => {

    try {

        const { email } = req.body;

        if (!email) {
            return apiResponse(res, 400, false, "Email is required.");
        }

        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.findOne({
            email: normalizedEmail
        });

        // Generic response protects user account privacy
        const successMessage =
            "If an account exists with this email, a password reset link has been sent.";

        if (!user) {
            return apiResponse(res, 200, true, successMessage);
        }

        // Generate secure reset token
        const { resetToken, hashedToken } = generateResetToken();

        user.resetPasswordToken = hashedToken;

        // Token expires after 15 minutes
        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

        await user.save();

        // Create password reset link
        const resetURL =
            `${process.env.FRONTEND_URL}/pages/reset-password.html?token=${resetToken}`;

        const emailHTML = `
            <h2>Formora Password Reset</h2>

            <p>Hello ${user.name},</p>

            <p>We received a request to reset your password.</p>

            <p>Click the button below to create a new password:</p>

            <a href="${resetURL}"
               style="display:inline-block;
                      padding:12px 20px;
                      background:#4f46e5;
                      color:white;
                      text-decoration:none;
                      border-radius:6px;">
                Reset Password
            </a>

            <p>This link will expire in 15 minutes.</p>

            <p>If you did not request this, you can ignore this email.</p>

            <p>Regards,<br>Formora Team</p>
        `;

        try {

            await sendEmail(
                user.email,
                "Formora - Password Reset",
                emailHTML
            );

        } catch (emailError) {

            user.resetPasswordToken = null;
            user.resetPasswordExpires = null;

            await user.save();

            throw emailError;
        }

        return apiResponse(res, 200, true, successMessage);

    } catch (error) {

        console.error("Forgot Password Error:", error);

        return apiResponse(
            res,
            500,
            false,
            "Unable to process your request. Please try again."
        );

    }

};
// RESET PASSWORD

const resetPassword = async (req, res) => {

    try {

        const { token, password } = req.body;

        // Validate input
        if (!token || !password) {
            return apiResponse(
                res,
                400,
                false,
                "Token and new password are required."
            );
        }

        if (password.length < 6) {
            return apiResponse(
                res,
                400,
                false,
                "Password must contain at least 6 characters."
            );
        }

        // Hash the received reset token
        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Find user with valid, non-expired token
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!user) {
            return apiResponse(
                res,
                400,
                false,
                "Password reset link is invalid or has expired."
            );
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(password, 10);

        user.password = hashedPassword;

        // Clear reset token after successful use
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;

        await user.save();

        return apiResponse(
            res,
            200,
            true,
            "Your password has been reset successfully."
        );

    } catch (error) {

        console.error("Reset Password Error:", error);

        return apiResponse(
            res,
            500,
            false,
            "Unable to reset password. Please try again."
        );

    }

};
module.exports = {
    registerUser,
    verifyEmail,
    resendVerificationOTP,
    forgotPassword,
    resetPassword,
    loginUser,
    getMyProfile,
    updateProfile,
    changePassword,
    uploadProfilePicture
};