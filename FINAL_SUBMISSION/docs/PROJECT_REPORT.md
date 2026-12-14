# Project Report: CareerPulse — Job Application Tracker

**Project Title:** CareerPulse — Full-Stack Job Application Tracker  
**Technology Stack:** React.js, Vite, Tailwind CSS, Recharts, Python Flask REST API, SQLAlchemy, PyJWT, MySQL  
**Date:** December 2026

---

## 1. Project Abstract

**CareerPulse (Job Application Tracker)** is a full-stack SaaS web application engineered to help students, fresh graduates, and job seekers organize and optimize their job search lifecycle. Traditional job hunting relies on scattered spreadsheets, calendar entries, and email threads, causing missed deadlines, forgotten recruiter contacts, and poor visibility into application conversion rates. CareerPulse unifies job tracking, multi-round interview scheduling, deadline reminders, in-app notifications, and data-driven career analytics into a single secure platform backed by a Python Flask REST API and a normalized MySQL relational database.

---

## 2. Problem Statement

Active job seekers frequently apply to dozens of roles across multiple job boards (LinkedIn, Wellfound, Indeed, company career portals, referrals) simultaneously. Without a dedicated workflow system:
1. Candidates lose track of which stage each application is in (`Wishlist`, `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`, `Withdrawn`).
2. Interview rounds, interviewer details, meeting links, and preparation notes become fragmented across notes apps and calendars.
3. Application deadlines and follow-up dates are easily overlooked, costing opportunities.
4. Job seekers lack quantitative feedback—such as interview conversion rate or application success rate—needed to refine their strategy.

---

## 3. Project Objectives

1. **Centralized Tracking:** Provide a structured, searchable, filterable repository for all job applications with 18+ domain-specific fields.
2. **Secure Multi-User Persistence:** Implement JWT-authenticated accounts with password hashing and strict user-level data isolation in MySQL.
3. **Real-Time Analytics:** Compute live dashboard metrics, monthly trends, status distributions, and interview-to-offer conversion rates directly from database records.
4. **Interview & Calendar Management:** Support scheduling multi-round interviews, storing preparation/feedback notes, and viewing events in both list and monthly calendar layouts.
5. **Proactive Reminders & Alerts:** Automatically detect upcoming interviews, approaching/overdue deadlines, and pending follow-up tasks via an in-app notification engine.
6. **Portability & Production Readiness:** Offer CSV report export, responsive light/dark SaaS UI, automated testing, and Dockerized deployment configuration.

---

## 4. Existing System vs. Proposed System

| Dimension | Existing Manual System (Spreadsheets / Notes) | Proposed System (CareerPulse) |
|---|---|---|
| **Data Organization** | Flat, error-prone rows with inconsistent columns | Normalized 6-table MySQL relational schema with foreign keys & validation |
| **Interview Tracking** | Separate calendar apps and untied text documents | Relational interview rounds linked directly to each application + prep notes |
| **Deadlines & Follow-ups** | Manual checking; high risk of missed dates | Automated in-app notification sync flagging upcoming & overdue items |
| **Analytics** | Manual formulas; static or missing charts | Live SQL-backed Recharts visualizations & conversion KPIs + CSV export |
| **Security & Access** | Local files with no multi-device sync or auth | JWT authentication, Werkzeug password hashing, and per-user isolation |
| **User Experience** | Cluttered grid UI; poor mobile usability | Responsive Linear/Notion-inspired SaaS interface with Light & Dark themes |

---

## 5. Functional Requirements

1. **Authentication Module:** User registration, login, logout, JWT verification, protected dashboard routes.
2. **Dashboard Module:** KPI cards (Total, Applied, Interviews Scheduled, Offers, Rejected, Success Rate, Interview Conversion Rate, Overdue Tasks), Status Distribution chart, Monthly Activity chart, Upcoming Interviews, Deadlines, Recent Activity.
3. **Application Management (CRUD):** Create, view, edit, delete, and quick-update status across 7 lifecycle stages; store company, role, salary, dates, URLs, recruiter info, and notes.
4. **Search, Filter, Sort & Pagination:** Search by company/title/location; filter by status, employment type, work mode, location; sort by application date, deadline, or alphabetical order; paginated results.
5. **Interview & Calendar Module:** Schedule/edit/delete interview rounds, update status (`Scheduled`, `Completed`, `Cancelled`, `Rescheduled`), view upcoming/past rounds, and browse monthly calendar agendas.
6. **Reminders & Notifications Module:** Create/complete/delete follow-up reminders; auto-sync alerts for interviews within 48h, upcoming/overdue deadlines, and status changes; mark single/all as read.
7. **Analytics & Export Module:** 12-month trends, status breakdown, company pipeline table, work mode split, source breakdown, and CSV export.
8. **Profile & Settings Module:** Update personal details, avatar accent color, theme preference, deadline alert window, and change password.

---

## 6. Non-Functional Requirements

- **Security:** Passwords hashed via Werkzeug (`scrypt`/`pbkdf2`); stateless HMAC-SHA256 JWT tokens; SQLAlchemy parameterized queries preventing SQL injection; strict `user_id` scoping on every query.
- **Performance:** Indexed MySQL columns on `(user_id, status)`, `(user_id, company_name)`, `(user_id, application_date)`, and `(user_id, scheduled_at)`; server-side pagination; Vite production asset bundling with gzip.
- **Usability & Accessibility:** Consistent typography, clear status color semantics, keyboard-accessible modals (`Escape` to close), toast feedback, and confirmation dialogs for destructive actions.
- **Responsiveness:** Fluid CSS grid/flexbox layouts verified at Desktop (`1440px`), Tablet (`768px`), and Mobile (`390px`) with zero horizontal overflow.
- **Maintainability:** Clean separation of concerns across React components/contexts, Flask blueprints/services/models, and SQL schema scripts.

---

## 7. Technology Stack

- **Frontend:** React 18, Vite 7, Tailwind CSS 3, React Router v6, Recharts, Lucide React, Axios.
- **Backend:** Python 3.12, Flask 3.0, Flask-SQLAlchemy, Flask-CORS, PyJWT, Werkzeug, Waitress / Gunicorn.
- **Database:** MySQL 8.0 / MariaDB 10.4 (`InnoDB`, `utf8mb4_unicode_ci`).
- **Testing & DevOps:** Pytest, Playwright, Docker, Docker Compose, Nginx, Git.

---

## 8. System Architecture Diagram

![System Architecture Diagram](diagrams/system_architecture.png)

The system follows a three-tier client-server architecture:
- **Presentation Tier (React SPA):** Renders interactive views, manages JWT state, and communicates asynchronously via Axios (`/api/*`).
- **Application Tier (Flask REST API):** Enforces JWT authentication, validates inputs, orchestrates business logic (`analytics_service`, `notification_sync`), and returns structured JSON/CSV responses.
- **Data Tier (MySQL):** Persists relational records across 6 normalized tables with cascading foreign keys and composite indexes.

---

## 9. Database ER Diagram & Schema Summary

![Database ER Diagram](diagrams/database_er_diagram.png)

Tables implemented: `users`, `job_applications`, `application_status_history`, `interviews`, `reminders`, and `notifications`. Full column definitions and constraints are documented in [`DATABASE_SCHEMA.md`](DATABASE_SCHEMA.md).

---

## 10. Application Workflow Diagram

![Application Workflow Diagram](diagrams/application_workflow.png)

---

## 11. Implementation Highlights & Screenshots

All screenshots are stored in [`../screenshots/`](../screenshots/):
- **Dashboard (Light & Dark Mode):** `02_dashboard_light.png`, `03_dashboard_dark.png`
- **Applications Pipeline & Detail View:** `04_applications_list.png`, `05_application_detail.png`
- **Interview Management & Monthly Calendar:** `06_interviews_page.png`, `07_calendar_page.png`
- **Analytics & CSV Export:** `08_analytics_page.png`
- **Reminders, Notifications & Settings:** `09_notifications_reminders.png`, `10_settings_page.png`
- **Mobile Responsive Views:** `11_mobile_dashboard.png`, `12_mobile_applications.png`

---

## 12. Installation, Execution & Testing Summary

Refer to [`../README.md`](../README.md) and [`DEPLOYMENT_GUIDE.md`](DEPLOYMENT_GUIDE.md) for setup commands, and [`TESTING_REPORT.md`](TESTING_REPORT.md) for full backend (`7/7 passed`) and Playwright E2E (`22/22 passed`) verification logs.

---

## 13. Future Enhancements

1. **AI Resume & JD Match Scoring:** Analyze uploaded resumes against job descriptions to surface keyword gaps.
2. **Browser Extension Clipper:** One-click import of job postings directly from LinkedIn, Greenhouse, or Lever.
3. **Optional Email / Calendar Sync:** Integrate SMTP/SendGrid and Google Calendar OAuth for external calendar invites.
4. **Kanban Drag-and-Drop Board:** Add a toggleable drag-and-drop board view alongside the tabular pipeline.

---

## 14. Conclusion

CareerPulse successfully fulfills all functional, architectural, security, and UI/UX objectives of an industry-standard Job Application Tracker. By integrating a responsive React SaaS interface with a modular Flask REST API and normalized MySQL database—verified through automated backend and browser end-to-end tests—the platform empowers job seekers to manage their career pipeline with clarity, accountability, and measurable insights.
