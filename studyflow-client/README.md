# StudyFlow — Frontend

Your Academic Command Center. Built with React 18 + Tailwind CSS v3 + Vite.

## Stack

- **React 18** (plain JS, no TypeScript)
- **React Router DOM v6** — client-side routing
- **Tailwind CSS v3** — all styling
- **Chart.js v4 + react-chartjs-2** — analytics charts
- **Framer Motion** — page transitions and animations
- **Headless UI** — modals and dialogs
- **Heroicons** — icon set
- **date-fns** — date arithmetic
- **react-hot-toast** — notifications
- **Axios** — API calls

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Create .env file
cp .env.example .env
# Edit VITE_API_URL to point to your backend

# 3. Start dev server
npm run dev

# 4. Build for production
npm run build
```

## Features

- **Dashboard** — 9 widgets: tasks, habits, next class, productivity, quote, academic snapshot, exam countdown, portal sync
- **Task Manager** — full CRUD, reminders, Browser Notification API
- **Timetable** — portal (read-only) + manual study blocks, 7-day grid
- **Habit Tracker** — streak tracking, heatmap, weekly/monthly charts
- **Grades & CGPA** — fully inline-editable table, CGPA calculator, predictions, marks-required calculator, configurable grading scheme
- **Analytics** — 5 Chart.js charts: subject performance, CGPA trend, grade distribution, attendance, weekly productivity
- **SWOT Analyzer** — auto-generated from marks + attendance
- **Distraction Tracker** — category logger, pie + bar charts
- **Productivity Score** — daily score formula, procrastination pattern detector
- **Exam Countdown** — portal + manual exams, color-coded urgency
- **Motivation Board** — masonry sticky notes + 64 quotes library
- **eCampus Portal** — connect/sync/disconnect with animated progress steps

## Architecture

- `src/context/` — AuthContext, ThemeContext, DataContext, NotifContext
- `src/hooks/` — useTasks, useHabits, useGrades, usePortal, useNotifications, useProductivity
- `src/utils/` — gradeCalc, cgpaCalc, productivityCalc, swotEngine, procrastDetector, dateUtils
- `src/services/` — api.js (Axios instance + interceptors), portalService, authService
- `src/components/` — feature-organized component folders

## localStorage Keys

| Key | Contents |
|-----|----------|
| `studyflow_auth` | JWT + user object |
| `studyflow_tasks_{userId}` | Task array |
| `studyflow_habits_{userId}` | Habit array with history |
| `studyflow_grades_{userId}` | Subject array with marks |
| `studyflow_scheme_{userId}` | Grading scheme |
| `studyflow_distractions_{userId}` | Distraction logs |
| `studyflow_exams_{userId}` | Manual exams |
| `studyflow_notes_{userId}` | Personal sticky notes |
| `studyflow_portal_cache_{userId}` | Portal data cache |
| `studyflow_theme` | dark \| light |
