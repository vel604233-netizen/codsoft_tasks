# CareerHub – Job Portal

A full-stack Job Portal application developed as part of the **CODSOFT Internship – Task 3**.

CareerHub connects job seekers and recruiters through a centralized platform where candidates can explore job opportunities, apply for positions, manage their profiles, and communicate with recruiters.

Recruiters can create job postings, manage applications, review candidate profiles, and communicate with applicants.

## Project Overview

CareerHub is designed to simplify the recruitment process by providing separate experiences for candidates and recruiters.

### Main Features

#### Authentication and Security
- Candidate and recruiter registration.
- Login and authentication using JWT.
- Password encryption using BCrypt.
- Email OTP verification.
- Role-based access for candidates and recruiters.

#### Candidate Features
- Candidate dashboard.
- Profile management.
- Profile photo and resume support.
- Browse and search available jobs.
- Apply for job opportunities.
- Track application status.
- Communicate with recruiters through application-based chat.

#### Recruiter Features
- Recruiter dashboard.
- Create and manage job postings.
- View candidate applications.
- Review applicant information.
- Update application statuses.
- Communicate with candidates.

#### Communication
- Application-based messaging.
- Real-time communication support using WebSocket and STOMP.
- Voice and video communication support using WebRTC.
- Phone dialler integration through phone links where supported by the device.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Frontend tooling | Vite |
| Backend | Java |
| Backend Framework | Spring Boot |
| Database | H2 Database |
| ORM | Spring Data JPA / Hibernate |
| Authentication | Spring Security |
| Token Management | JWT |
| Password Security | BCrypt |
| Email | Spring Mail |
| Real-time Messaging | WebSocket, STOMP, SockJS |
| Voice/Video | WebRTC |
| Build Tool | Maven |
| Version Control | Git and GitHub |

## Project Structure

```text
Task-3-Job-Portal/
│
├── backend/
│   ├── src/
│   │   └── main/
│   │       ├── java/
│   │       │   └── com/codsoft/careerhub/
│   │       │       ├── config/
│   │       │       ├── controller/
│   │       │       ├── entity/
│   │       │       ├── repository/
│   │       │       ├── service/
│   │       │       └── CareerhubApplication.java
│   │       └── resources/
│   │           └── application.properties
│   ├── pom.xml
│   └── data/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── assets/
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

*The exact folders may vary as the project develops.*

## Installation and Setup

### Prerequisites

- Java 25
- Maven
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/vel604233-netizen/codsoft_tasks.git
```

### 2. Navigate to the Project

```bash
cd codsoft_tasks/Task-3-Job-Portal
```

### 3. Configure Backend Environment Variables

Configure the following environment variables before starting the backend:

```text
MAIL_USERNAME=your-gmail-address
MAIL_APP_PASSWORD=your-gmail-app-password
CAREERHUB_JWT_SECRET=your-base64-jwt-secret
```

Use a Gmail App Password for email authentication. Do not commit credentials or secrets to GitHub.

### 4. Start the Backend

```bash
cd backend
mvn spring-boot:run
```

Backend address:

```text
http://localhost:8080
```

### 5. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend address:

```text
http://localhost:5173
```

## Application Workflow

1. A user registers as a candidate or recruiter.
2. Email verification is completed using OTP.
3. The user logs in securely.
4. Candidates browse jobs and submit applications.
5. Recruiters create job postings and review applications.
6. Recruiters update application statuses.
7. Candidates and recruiters can communicate through the application.

## Database

CareerHub uses an H2 file-based database for local development.

The database is configured to persist data locally between application restarts.

## Security Considerations

- Passwords are hashed using BCrypt.
- JWT is used for authentication.
- Role-based authorization separates candidate and recruiter access.
- Sensitive configuration values are supplied through environment variables.
- Credentials and local database files should not be committed to a public repository.

## Internship Information

**Program:** CODSOFT Internship  
**Task:** Task 3 – Job Portal  
**Project:** CareerHub  
**Repository:** https://github.com/vel604233-netizen/codsoft_tasks

## Future Enhancements

- Advanced job filtering and recommendations.
- Resume parsing and candidate matching.
- Recruiter analytics dashboard.
- Notification system.
- Production database integration.
- Deployment and cloud hosting.

## Author

Developed as part of the CODSOFT Internship program.

