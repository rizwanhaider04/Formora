# Formora — Online Survey System

**Formora** is a full-stack online survey management platform designed to simplify the process of creating, sharing, conducting, and analyzing surveys. It provides an intuitive interface for survey creators and participants, along with AI-powered assistance to enhance the survey creation experience.

## Project Overview

Formora enables users to create and manage surveys, collect responses, and analyze survey results through a centralized platform. It also integrates AI-powered assistance to help users generate and improve survey questions.

## Key Features

- **User Authentication:** Secure user registration and login using JWT authentication.
- **Email Verification:** OTP-based email verification.
- **Password Management:** Forgot password, password reset, and password change functionality.
- **Survey Creation:** Create, edit, preview, and publish surveys.
- **Multiple Question Types:** Text, multiple-choice, checkbox, dropdown, rating, and yes/no questions.
- **Survey Participation:** Share surveys and collect responses from participants.
- **Response Management:** Manage and review submitted survey responses.
- **Analytics Dashboard:** View survey response statistics and analytics.
- **QUESTRA AI Assistant:** AI-powered survey and question generation and improvement.
- **WISE Voice Assistant:** Voice-based interaction and assistance.

## Technology Stack

### Frontend
- HTML5
- CSS3
- JavaScript (Vanilla JavaScript)
- Bootstrap 5

### Backend
- Node.js
- Express.js
- RESTful APIs

### Database
- MongoDB Atlas

### Authentication & Services
- JSON Web Token (JWT)
- Nodemailer
- Google Gemini API

### Deployment
- Vercel (Frontend)
- SnapDeploy (Backend)

## Project Structure

```text
Formora/
├── frontend/
├── backend/
├── docs/
├── .gitattributes
├── .gitignore
└── README.md
```

## Live Demo

Explore the deployed application:

**Frontend:** https://formora-frontend.vercel.app/

**Backend:** https://formora-backend-f231b.containers.snapdeploy.app

*Note: The backend may take some time to respond after a period of inactivity due to the hosting provider's free-tier sleep policy.*

## Installation and Setup

To run Formora locally, follow these steps:

### 1. Clone the Repository

```bash
git clone https://github.com/rizwanhaider04/Formora.git
cd Formora
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory and configure the required environment variables:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:5500
EMAIL_USER=your_email_address
EMAIL_APP_PASSWORD=your_email_app_password
GEMINI_API_KEY=your_gemini_api_key
```

Start the backend server using the command configured in your `package.json`.

### 3. Frontend Setup

Configure the frontend API base URL to point to your local backend, then open the frontend using a local development server.

## Security

- Sensitive credentials and API keys should be stored in environment variables.
- Never commit `.env` files or private credentials to version control.
- Authentication is handled using JSON Web Tokens.

## Project Status

**Status:** Developed and Deployed

---

**Formora — Create. Share. Analyze.**