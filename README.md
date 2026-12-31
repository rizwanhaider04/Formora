Formora — AI-Powered Online Survey Management System

Formora is a full-stack online survey management platform designed to simplify the creation, sharing, management, and analysis of online surveys. It provides an intuitive experience for survey creators and participants, enhanced with AI-powered assistance.

Project Overview

Formora enables users to create and manage surveys, collect responses, and analyze survey results through a centralized platform. By combining modern web technologies with AI-powered tools, Formora makes survey creation and management more efficient.

Key Features

- User Authentication: Secure user registration and login using JWT authentication.
- Email Verification: OTP-based email verification.
- Password Management: Forgot password, password reset, and password change functionality.
- Survey Creation: Create, edit, preview, and publish surveys.
- Multiple Question Types: Text, multiple-choice, checkbox, dropdown, rating, and yes/no questions.
- Survey Participation: Share surveys and collect responses from participants.
- Response Management: View and manage submitted survey responses.
- Analytics Dashboard: Monitor survey response statistics and results.
- QUESTRA AI Assistant: Generate surveys, create survey questions, and improve existing questions using AI.
- WISE Voice Assistant: Voice-based AI interaction and assistance.

Technology Stack

Frontend

- HTML5
- CSS3
- Vanilla JavaScript
- Bootstrap 5

Backend

- Node.js
- Express.js
- RESTful APIs

Database

- MongoDB Atlas

Authentication & Services

- JSON Web Token (JWT)
- Nodemailer
- Google Gemini API

Deployment

- Vercel — Frontend
- SnapDeploy — Backend

Project Structure

Formora/
├── frontend/
├── backend/
├── docs/
├── .gitattributes
├── .gitignore
└── README.md

Live Demo

Explore the deployed application:

- Frontend: https://formora-frontend.vercel.app/
- Backend: https://formora-backend-f231b.containers.snapdeploy.app

Important: Backend Wake-up Instructions

The backend is hosted on a free-tier hosting service and may enter sleep mode after a period of inactivity.

Before using the application:

1. Open the "Backend Wake-up Link" (https://formora-backend-f231b.containers.snapdeploy.app).
2. Wait until the backend wakes up and displays its API running message.
3. Once the backend is active, open the "Formora Frontend" (https://formora-frontend.vercel.app/).

The initial response may take some time due to free-tier hosting limitations.

Security

- Sensitive credentials and API keys are stored in environment variables.
- Private credentials and ".env" files should never be committed to version control.
- JWT authentication is used for protected application functionality.
- Database credentials and third-party API keys must remain private.

Project Status

Developed and Deployed

Formora demonstrates practical implementation of full-stack web development, REST API integration, database management, authentication, and AI-powered application features.

---

Formora — Create. Share. Analyze.