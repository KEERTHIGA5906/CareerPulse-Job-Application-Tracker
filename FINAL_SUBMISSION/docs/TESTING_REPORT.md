# Automated Testing Report — CareerPulse Job Application Tracker

**Test Execution Date:** December 14, 2026  
**Environment:** Windows 11, Python 3.12.4, Node.js v24.14.0, MariaDB 10.4.32 (MySQL-compatible), Chromium (Playwright 1.63.0)

---

## 1. Executive Summary

Both the **Backend API & MySQL Integration Test Suite** (`pytest`) and the **Full-Stack Browser End-to-End & Responsive Test Suite** (`Playwright`) were executed against live database and application servers. All test cases passed with zero failures, zero console errors, zero uncaught page errors, and zero HTTP 5xx server errors.

| Test Suite | Scope | Passed | Failed | Execution Time |
|---|---|---|---|---|
| Backend Pytest (`tests/backend/test_api.py`) | Auth, JWT, CRUD, Validation, Isolation, Analytics, CSV | 7 | 0 | 5.79s |
| Browser E2E (`tests/e2e/run_e2e_and_screenshots.py`) | UI Flows, Persistence, Charts, CSV, Dark Mode, Responsive | 22 | 0 | ~24s |
| Production Build (`vite build` + Waitress `wsgi.py`) | Static Bundle + Production WSGI Health Check | 2 | 0 | ~13s |

---

## 2. Backend Pytest Results (`tests/backend/test_api.py`)

Executed against isolated MySQL test schema `job_application_tracker_test`:

1. `test_health_endpoint` — **PASSED**: Verified `/api/health` returns `200 OK` and `database: "connected"`.
2. `test_registration_login_and_me` — **PASSED**: Verified user registration (`201`), password hashing exclusion (`password_hash` never returned), duplicate email rejection (`409`), JWT login (`200`), and `/api/auth/me` token validation.
3. `test_unauthorized_access_blocked` — **PASSED**: Confirmed `/api/applications`, `/api/dashboard`, `/api/interviews`, `/api/analytics`, and `/api/profile` return `401 Unauthorized` without a valid JWT.
4. `test_invalid_inputs_rejected` — **PASSED**: Confirmed malformed emails, short passwords, empty company names, and invalid status enums return `400 Bad Request` with structured field details.
5. `test_application_crud_filter_sort_and_isolation` — **PASSED**: Verified create, search, filter by employment type & work mode, alphabetical sorting, `PATCH` status update, `PUT` update, cross-user data isolation (`404` for other users), and `DELETE`.
6. `test_interviews_reminders_notifications_dashboard_and_csv` — **PASSED**: Verified interview scheduling auto-advances application status (`Applied` → `Interview`), interview status updates, overdue reminder detection, real-time notification sync, dashboard KPI calculation, analytics aggregation, and `text/csv` export download.
7. `test_profile_update_and_password_change` — **PASSED**: Verified profile preference persistence (`theme_preference`, `deadline_reminder_days`), password change validation, and re-login with new credentials.

---

## 3. End-to-End Browser & Responsive Verification (Playwright)

Executed against live React Vite frontend (`http://127.0.0.1:5173`) connected to live Flask + MySQL backend (`http://127.0.0.1:5000`):

- **Authentication & Persistence:** Registration, redirect to `/dashboard`, creating an application (`Playwright Systems`), reloading the browser (`F5`), and confirming database persistence across refresh — **PASSED**.
- **Interview Scheduling:** Scheduling a new interview round directly from the Application Detail page — **PASSED**.
- **Dashboard & Theme Switching:** Demo login (`alex.morgan@careerpulse.dev`), verifying real MySQL KPI metrics (`12` total applications) and Recharts rendering, toggling Light/Dark mode — **PASSED**.
- **Search, Filter, Sort & Pagination:** Live search (`Stripe`), status filter (`Offer` → `Datadog`), alphabetical sorting (`Airbnb` first), and pagination to Page 2 — **PASSED**.
- **Modules:** Application Detail, Interviews Management, Monthly Calendar, Analytics & CSV Download (`job_applications_report.csv`), Reminders & Notifications, and Profile Settings — **PASSED**.
- **Responsive Viewports:** Verified Mobile (`390×844`) and Tablet (`768×1024`) layouts have zero horizontal overflow (`scrollWidth <= innerWidth + 2`) — **PASSED**.
- **Runtime Stability:** `0` uncaught page errors, `0` browser console errors, `0` HTTP 5xx responses — **PASSED**.
