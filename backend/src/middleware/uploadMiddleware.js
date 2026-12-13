const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// Profile image storage directory
const uploadDirectory = path.join(
    __dirname,
    "../../uploads/profiles"
);

// Create directory automatically if it doesn't exist
fs.mkdirSync(uploadDirectory, { recursive: true });

// Configure storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        const extension = {
            "image/jpeg": ".jpg",
            "image/png": ".png",
            "image/webp": ".webp"
        }[file.mimetype];

        const uniqueName = `${crypto.randomUUID()}${extension}`;

        cb(null, uniqueName);
    }
});

// Allow only supported image formats
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only JPG, PNG, and WEBP images are allowed."));
    }
};

// Configure Multer
const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 2 * 1024 * 1024 // 2 MB
    }
});

module.exports = upload;