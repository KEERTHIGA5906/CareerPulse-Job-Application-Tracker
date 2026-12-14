# Database Schema Documentation — CareerPulse

**Database Engine:** MySQL 8.0+ / MariaDB 10.4+ (`InnoDB`, `utf8mb4_unicode_ci`)  
**Database Name:** `job_application_tracker`  
**Schema Source:** [`database/schema.sql`](../database/schema.sql)

---

## Entity Overview

The relational database is normalized to Third Normal Form (3NF) with strict user-level data isolation via `user_id` foreign keys and cascading referential integrity.

### 1. `users`
Stores authenticated job seekers and their workspace preferences.
- **Primary Key:** `id` (`INT AUTO_INCREMENT`)
- **Unique Constraints:** `email` (`VARCHAR(160)`)
- **Columns:** `full_name`, `email`, `password_hash`, `phone`, `location`, `target_role`, `bio`, `avatar_color`, `theme_preference` (`ENUM('light','dark','system')`), `email_notifications`, `deadline_reminder_days`, `created_at`, `updated_at`.

### 2. `job_applications`
Core table storing every tracked job opportunity.
- **Primary Key:** `id` (`INT AUTO_INCREMENT`)
- **Foreign Key:** `user_id` → `users.id` (`ON DELETE CASCADE`)
- **Columns:** `company_name`, `job_title`, `job_description`, `job_location`, `employment_type`, `work_mode`, `salary_range`, `application_date`, `application_deadline`, `application_source`, `company_website`, `job_posting_url`, `recruiter_name`, `recruiter_email`, `recruiter_contact`, `status`, `priority`, `personal_notes`, `created_at`, `updated_at`.
- **Indexes:**
  - `idx_apps_user_status (user_id, status)`
  - `idx_apps_user_company (user_id, company_name)`
  - `idx_apps_user_title (user_id, job_title)`
  - `idx_apps_user_app_date (user_id, application_date)`
  - `idx_apps_user_deadline (user_id, application_deadline)`
  - `idx_apps_user_emp_type (user_id, employment_type)`

### 3. `application_status_history`
Audit log of every status transition for timeline rendering and recent activity feed.
- **Primary Key:** `id`
- **Foreign Keys:** `application_id` → `job_applications.id` (`ON DELETE CASCADE`), `user_id` → `users.id` (`ON DELETE CASCADE`)
- **Columns:** `old_status`, `new_status`, `note`, `changed_at`.

### 4. `interviews`
Tracks individual interview rounds linked to a job application.
- **Primary Key:** `id`
- **Foreign Keys:** `application_id` → `job_applications.id` (`ON DELETE CASCADE`), `user_id` → `users.id` (`ON DELETE CASCADE`)
- **Columns:** `round_name`, `round_number`, `interview_type`, `scheduled_at`, `duration_minutes`, `interviewer_name`, `interviewer_email`, `interviewer_role`, `meeting_link_or_location`, `preparation_notes`, `feedback_notes`, `status`, `created_at`, `updated_at`.
- **Indexes:** `idx_interviews_user_sched (user_id, scheduled_at)`, `idx_interviews_user_status (user_id, status)`.

### 5. `reminders`
Tracks follow-ups, deadline alerts, and preparation tasks.
- **Primary Key:** `id`
- **Foreign Keys:** `user_id` → `users.id` (`ON DELETE CASCADE`), `application_id` → `job_applications.id` (`ON DELETE CASCADE`, nullable), `interview_id` → `interviews.id` (`ON DELETE CASCADE`, nullable).
- **Columns:** `title`, `description`, `due_at`, `reminder_type`, `is_completed`, `completed_at`, `created_at`, `updated_at`.

### 6. `notifications`
Stores in-app alerts generated automatically for upcoming interviews, imminent/overdue deadlines, due reminders, and status updates.
- **Primary Key:** `id`
- **Foreign Keys:** `user_id` → `users.id` (`ON DELETE CASCADE`), optional `application_id`, `interview_id`, `reminder_id` (`ON DELETE SET NULL`).
- **Unique Constraint:** `uq_notifications_user_event (user_id, event_key)` prevents duplicate automated alert generation.
