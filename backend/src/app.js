const express = require("express");
const path = require("path");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const surveyRoutes = require("./routes/surveyRoutes");
const responseRoutes = require("./routes/responseRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const questraRoutes = require("./routes/questraRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

// Middleware
app.use(cors());
app.use(express.json())
// Serve uploaded profile images
app.use(
    "/uploads",
    express.static(path.join(__dirname, "../uploads"))
);
// API Routes
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Online Survey System API is running!"
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/surveys", surveyRoutes);
app.use("/api/responses", responseRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/questra", questraRoutes);

// Error Handling
app.use(notFound);
app.use(errorHandler);

module.exports = app;