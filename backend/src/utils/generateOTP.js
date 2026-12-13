const crypto = require("crypto");

const generateOTP = () => {

    // Generate a secure 6-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString();

    // Hash OTP using SHA-256
    const hashedOTP = crypto
        .createHash("sha256")
        .update(otp)
        .digest("hex");

    return {
        otp,
        hashedOTP
    };
};

module.exports = generateOTP;