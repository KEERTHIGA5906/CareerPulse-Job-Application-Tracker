# API Documentation — CareerPulse Job Application Tracker

**Base URL:** `http://localhost:5000/api`  
**Authentication:** Bearer JWT (`Authorization: Bearer <token>`)  
**Content-Type:** `application/json`

---

## 1. Health Check
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | No | Verifies API and MySQL database connectivity. |

**Response (`200 OK`):**
```json
{
  "status": "ok",
  "database": "connected",
  "service": "job-application-tracker-api"
}
```

---

## 2. Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Create a new user account and return a JWT token. |
| `POST` | `/api/auth/login` | No | Authenticate with email and password; returns JWT + user profile. |
| `POST` | `/api/auth/logout` | Yes | Logout acknowledgment endpoint. |
| `GET` | `/api/auth/me` | Yes | Return the currently authenticated user profile. |

### Register Request (`POST /api/auth/register`)
```json
{
  "full_name": "Alex Morgan",
  "email": "alex@example.com",
  "password": "StrongPassword123",
  "target_role": "Full-Stack Engineer",
  "location": "San Francisco, CA"
}
```
- **201 Created:** Returns `{ message, token, user }`
- **400 Bad Request:** Validation error (short password, invalid email)
- **409 Conflict:** Email already exists

---

## 3. User Profile & Settings
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/profile` | Yes | Fetch user profile and workspace preferences. |
| `PUT` | `/api/profile` | Yes | Update `full_name`, `phone`, `location`, `target_role`, `bio`, `avatar_color`, `theme_preference`, `email_notifications`, `deadline_reminder_days`. |
| `PUT` | `/api/profile/password` | Yes | Change password (`current_password`, `new_password`). |

---

## 4. Job Applications
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/applications` | Yes | List user applications with search, filters, sorting, and pagination. |
| `POST` | `/api/applications` | Yes | Create a new job application (auto-logs status history & notification). |
| `GET` | `/api/applications/:id` | Yes | Get full details including linked interviews, reminders, and status history. |
| `PUT` | `/api/applications/:id` | Yes | Update application fields and record status transition if changed. |
| `PATCH` | `/api/applications/:id/status` | Yes | Quick-update application status (`Wishlist`, `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`, `Withdrawn`). |
| `DELETE` | `/api/applications/:id` | Yes | Delete application and cascade linked interviews/reminders. |

### Query Parameters (`GET /api/applications`)
- `search`: Filter by company name, job title, or location (case-insensitive)
- `status`: `All` or one of the 7 statuses
- `employment_type`: `All` or `Full-time`, `Part-time`, `Internship`, `Contract`, `Freelance`
- `work_mode`: `All` or `Remote`, `Hybrid`, `On-site`
- `location`: Substring filter on `job_location`
- `sort_by`: `application_date`, `company_name`, `job_title`, `application_deadline`, `created_at`
- `sort_dir`: `asc` or `desc`
- `page` (default `1`), `per_page` (default `10`, max `100`)

---

## 5. Interviews
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/interviews` | Yes | List interviews (`timeframe=upcoming|past`, `status`, `application_id`, `search`). |
| `POST` | `/api/interviews` | Yes | Schedule a new interview round (auto-advances early-stage app to `Interview`). |
| `GET` | `/api/interviews/:id` | Yes | Fetch interview detail. |
| `PUT` | `/api/interviews/:id` | Yes | Update interview schedule, notes, interviewer info, or feedback. |
| `PATCH` | `/api/interviews/:id/status` | Yes | Update interview status (`Scheduled`, `Completed`, `Cancelled`, `Rescheduled`). |
| `DELETE` | `/api/interviews/:id` | Yes | Delete interview record. |

---

## 6. Reminders & Notifications
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/reminders` | Yes | List reminders (`status=pending|completed|overdue`). |
| `POST` | `/api/reminders` | Yes | Create a reminder (`title`, `due_at`, `reminder_type`, optional `application_id`). |
| `PUT` | `/api/reminders/:id` | Yes | Update reminder fields. |
| `PATCH` | `/api/reminders/:id/toggle` | Yes | Toggle `is_completed` state. |
| `DELETE` | `/api/reminders/:id` | Yes | Delete reminder. |
| `GET` | `/api/notifications` | Yes | Sync and list in-app alerts (`unread_only`, `category`) + `unread_count`. |
| `PATCH` | `/api/notifications/:id/read` | Yes | Mark notification as read. |
| `PATCH` | `/api/notifications/read-all` | Yes | Mark all notifications as read. |
| `DELETE` | `/api/notifications/:id` | Yes | Delete notification. |

---

## 7. Dashboard, Analytics & CSV Export
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/dashboard` | Yes | Returns KPI summary, status distribution, 8-month activity, upcoming interviews, deadlines, and recent activity. |
| `GET` | `/api/analytics` | Yes | Returns 12-month trends, company breakdown, work mode/source splits, and conversion metrics. |
| `GET` | `/api/analytics/export` | Yes | Downloads `job_applications_report.csv` (supports `?status=...`). |

---

## Standard Error Format
All errors return consistent JSON payloads:
```json
{
  "error": "Descriptive error message",
  "status": 400,
  "details": {
    "field_name": "Validation hint"
  }
}
```
