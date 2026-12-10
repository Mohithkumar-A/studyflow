# StudyFlow — Backend Server

Node.js + Express + MongoDB + eCampus Scraper

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start MongoDB (make sure it's running)
mongod

# 3. Start the server
npm run dev

# Server starts on http://localhost:5000
```

## 🎭 Demo Credentials

| Field    | Value                  |
|----------|------------------------|
| Email    | `demo@studyflow.app`   |
| Password | `Demo@1234`            |

The demo account is **auto-created on first server start**. No signup needed.

## ⚙️ Environment Variables

The `.env` file is pre-configured and ready to use. Key values:

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/studyflow
JWT_SECRET=studyflow_jwt_secret_key_2024_production_grade_32chars_min
ENCRYPT_KEY=4f3e2d1c...  (AES-256-GCM key, pre-generated)
ENCRYPT_IV=1a2b3c4d...   (AES-256-GCM IV, pre-generated)
ECAMPUS_BASE_URL=https://ecampus.psgtech.ac.in
FRONTEND_URL=http://localhost:5173
```

## 📡 API Endpoints

### Auth
| Method | Endpoint           | Description          |
|--------|--------------------|----------------------|
| POST   | /api/auth/signup   | Register new user    |
| POST   | /api/auth/login    | Login, get JWT       |
| POST   | /api/auth/logout   | Logout               |
| GET    | /api/auth/me       | Get current user     |

### Portal (eCampus Scraper)
| Method | Endpoint                  | Description                    |
|--------|---------------------------|--------------------------------|
| POST   | /api/portal/connect       | Connect eCampus account        |
| DELETE | /api/portal/disconnect    | Disconnect and clear data      |
| GET    | /api/portal/sync          | Manual re-scrape               |
| GET    | /api/portal/status        | Connection status              |
| GET    | /api/portal/marks         | CA marks from portal           |
| GET    | /api/portal/timetable     | Weekly timetable               |
| GET    | /api/portal/subjects      | Subject list                   |
| GET    | /api/portal/examtimetable | Exam/test timetable            |

### All other routes require `Authorization: Bearer <token>` header

## 🔐 Data Isolation

Every database query is scoped to `req.userId`. It is **impossible** for one user to access another user's data.

## 🕷️ eCampus Scraper

The scraper uses these **exact URLs** from the real portal:
- Login: `https://ecampus.psgtech.ac.in/studzone`
- Timetable: `/studzone/Attendance/TimeTable`
- Subjects: `/studzone/Attendance/courseplan`
- CA Marks: `/studzone/ContinuousAssessment/CAMarksView`
- Test Timetable: `/studzone/ContinuousAssessment/CATestTimeTable`

Login uses exact field names from the real HTML:
- `rollno` — student roll number
- `password` — password
- `chkterms` — terms checkbox
- `__RequestVerificationToken` — ASP.NET Core anti-forgery token

## 📁 Project Structure

```
studyflow-server/
├── server.js           ← Entry point, auto-seeds demo account
├── config/             ← DB connection, constants
├── middleware/         ← JWT auth, error handler, validator
├── models/             ← 12 Mongoose schemas
├── routes/             ← 11 route files, all user-scoped
├── scraper/            ← eCampus scraper (Axios + Cheerio)
├── scheduler/          ← node-cron auto-scrape every 4 hours
├── utils/              ← AES encryption, grade/CGPA calc, logger
└── logs/               ← Winston log files
```
