# CareerPulse — Job Application Tracker

A full-stack, SaaS-grade **Job Application Tracker** built with **React + Vite + Tailwind CSS**, **Python Flask REST API**, and **MySQL** relational persistence. Designed for students, fresh graduates, and active job seekers to manage applications, multi-round interviews, deadlines, follow-up reminders, and conversion analytics in one centralized workspace.

---

## Key Features

- **Secure JWT Authentication & User Isolation:** Registration, login, logout, Werkzeug password hashing, protected routes, and strict per-user data isolation.
- **Interactive Dashboard:** Real-time KPI cards (Total, Applied, Interviews Scheduled, Offers, Rejected), Application Success Rate, Interview Conversion Rate, Status Distribution Donut Chart, Monthly Activity Bar Chart, Upcoming Interviews, Deadlines, and Recent Activity feed.
- **Full Application Pipeline CRUD:** Track 18+ attributes per job (Company, Title, Description, Location, Employment Type, Work Mode, Salary Range, Dates, Deadlines, Source, URLs, Recruiter Name/Email/Contact, Status, Priority, Notes) across 7 lifecycle stages (`Wishlist`, `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`, `Withdrawn`).
- **Search, Filter, Sort & Pagination:** Instant search by company/title/location, filter by status, job type, work mode, and location, multi-column sorting (date, deadline, alphabetical), and server-side pagination.
- **Interview Management & Calendar:** Schedule multi-round interviews, store interviewer contacts, meeting links, preparation notes, and post-interview feedback; view both list cards and an interactive monthly calendar.
- **In-App Reminders & Smart Notifications:** Automatic alerts for upcoming interviews (within 48h), imminent/overdue application deadlines, overdue tasks, and status transitions.
- **Analytics & CSV Export:** 12-month trend area chart, company conversion table, work mode split, top sources, and one-click CSV report export.
- **Modern SaaS UI/UX:** Linear/Notion-inspired design, Light & Dark modes, responsive desktop/tablet/mobile layouts, toast notifications, and confirmation dialogs.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 7, Tailwind CSS 3, React Router v6, Recharts, Lucide React, Axios |
| **Backend** | Python 3.12, Flask 3.0, Flask-SQLAlchemy, Flask-CORS, PyJWT, Werkzeug, Waitress / Gunicorn |
| **Database** | MySQL 8.0 / MariaDB 10.4 (InnoDB, normalized 6-table relational schema) |
| **Testing** | Pytest (Backend API & DB integration), Playwright (Browser E2E & Responsive verification) |
| **DevOps** | Docker, Docker Compose, Nginx reverse proxy |

---

## Project Structure

```text
Job Application Tracker/
├── backend/
│   ├── app/
│   │   ├── models/          # SQLAlchemy ORM models (User, JobApplication, Interview, Reminder, Notification)
│   │   ├── routes/          # REST API blueprints (auth, profile, applications, interviews, reminders, notifications, analytics)
│   │   ├── services/        # Analytics aggregation & notification sync engine
│   │   ├── utils/           # JWT auth middleware, input validators, global error handlers
│   │   ├── config.py        # Environment-driven configuration
│   │   └── extensions.py    # SQLAlchemy initialization
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── run.py               # Development server
│   └── wsgi.py              # Production Waitress/Gunicorn WSGI entrypoint
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components, forms, modals, layout shell
│   │   ├── context/         # AuthContext, ThemeContext, ToastContext
│   │   ├── pages/           # Dashboard, Applications, Detail, Interviews, Calendar, Analytics, Notifications, Settings
│   │   ├── services/api.js  # Axios client with JWT interceptor
│   │   └── utils/           # Constants, status color maps, date formatters
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── database/
│   ├── schema.sql           # Normalized MySQL DDL schema
│   ├── init_db.py           # Automated database & table creation
│   └── seed.py              # Realistic demo data seeder
├── tests/
│   ├── backend/             # Pytest API & MySQL integration suite
│   └── e2e/                 # Playwright end-to-end & screenshot test suite
├── docs/                    # Full academic/industry submission docs, diagrams, PDF report, PPTX
├── screenshots/             # Captured desktop & mobile UI screenshots (light & dark)
├── docker-compose.yml
├── .env.example
└── .gitignore
```

---

## Quick Start (Local Development)

### 1. Prerequisites
- Python 3.10+
- Node.js 20+ & npm
- MySQL 8.0+ / MariaDB 10.4+ (e.g. XAMPP MySQL on `127.0.0.1:3306`)

### 2. Database Setup
```bash
# Ensure MySQL is running, then initialize schema & seed demo data:
backend\venv\Scripts\python.exe database\init_db.py
backend\venv\Scripts\python.exe database\seed.py
```

### 3. Run Backend Server
```bash
cd backend
venv\Scripts\python.exe run.py
# API runs on http://localhost:5000
```

### 4. Run Frontend Development Server
```bash
cd frontend
npm install
npm run dev
# App runs on http://localhost:5173
```

### Demo Evaluation Account
- **Email:** `alex.morgan@careerpulse.dev`
- **Password:** `DemoPass@123`

---

## Running Automated Tests

```bash
# Backend Pytest Suite (against job_application_tracker_test)
backend\venv\Scripts\pytest.exe -v tests\backend\test_api.py

# Browser E2E & Responsive Suite (requires running backend + frontend)
python tests\e2e\run_e2e_and_screenshots.py
```

---

## Documentation Deliverables

- [`docs/PROJECT_REPORT.md`](docs/PROJECT_REPORT.md) — Complete project report (Abstract, Problem Statement, Objectives, Existing vs Proposed System, Requirements, Architecture, Conclusion)
- [`docs/Job_Application_Tracker_Project_Report.pdf`](docs/Job_Application_Tracker_Project_Report.pdf) — Formatted PDF project report with diagrams & screenshots
- [`docs/Job_Application_Tracker_Presentation.pptx`](docs/Job_Application_Tracker_Presentation.pptx) — Concise presentation deck
- [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) — Complete REST endpoint reference
- [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) — Relational schema & ER reference
- [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md) — Automated backend & Playwright test report
- [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md) — Production & Docker deployment guide
