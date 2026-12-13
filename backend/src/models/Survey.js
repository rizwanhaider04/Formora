const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema({

    questionText: {
        type: String,
        required: true,
        trim: true
    },

    questionType: {
        type: String,
        enum: [
            "text",
            "multiple-choice",
            "checkbox",
            "dropdown",
            "rating",
            "yes-no"
        ],
        required: true
    },

    options: {
        type: [{
            type: String,
            trim: true
        }],
        default: []
    },

    required: {
        type: Boolean,
        default: false
    }

});

const surveySchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        description: {
            type: String,
            trim: true,
            default: "",
            maxlength: 1000
        },

        creator: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        questions: {
            type: [questionSchema],
            default: []
        },

        isPublished: {
            type: Boolean,
            default: false
        },

        status: {
            type: String,
            enum: ["draft", "published", "closed"],
            default: "draft"
        },

        expiresAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Survey", surveySchema);