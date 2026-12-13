const express = require("express");

const router = express.Router();
const {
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
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

// Register
router.post("/register", registerUser);

//Verify Email
router.post("/verify-email", verifyEmail);

//Resend OTP
router.post("/resend-verification", resendVerificationOTP);

//Forget Password
router.post("/forgot-password", forgotPassword);
//Reset Password
router.post("/reset-password", resetPassword);
// Login
router.post("/login", loginUser);

// Get Profile
router.get("/me", protect, getMyProfile);

// Update Profile
router.put("/profile", protect, updateProfile);
//update profile pic
const upload = require("../middleware/uploadMiddleware");

// Upload Profile Picture
router.put(
    "/profile-picture",
    protect,
    upload.single("profilePicture"),
    uploadProfilePicture
);
// Change Password
router.put("/change-password", protect, changePassword);

module.exports = router;