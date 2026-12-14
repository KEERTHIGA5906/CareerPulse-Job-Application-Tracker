-- Job Application Tracker - Normalized MySQL Schema
-- Compatible with MySQL 8.0+ and MariaDB 10.4+

CREATE DATABASE IF NOT EXISTS job_application_tracker
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE job_application_tracker;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(30) DEFAULT NULL,
    location VARCHAR(120) DEFAULT NULL,
    target_role VARCHAR(120) DEFAULT NULL,
    bio TEXT DEFAULT NULL,
    avatar_color VARCHAR(20) NOT NULL DEFAULT '#4F46E5',
    theme_preference ENUM('light', 'dark', 'system') NOT NULL DEFAULT 'light',
    email_notifications TINYINT(1) NOT NULL DEFAULT 1,
    deadline_reminder_days INT NOT NULL DEFAULT 3,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Job Applications Table
CREATE TABLE IF NOT EXISTS job_applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    company_name VARCHAR(150) NOT NULL,
    job_title VARCHAR(150) NOT NULL,
    job_description TEXT DEFAULT NULL,
    job_location VARCHAR(150) DEFAULT NULL,
    employment_type ENUM('Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance') NOT NULL DEFAULT 'Full-time',
    work_mode ENUM('Remote', 'Hybrid', 'On-site') NOT NULL DEFAULT 'Hybrid',
    salary_range VARCHAR(100) DEFAULT NULL,
    application_date DATE NOT NULL,
    application_deadline DATE DEFAULT NULL,
    application_source VARCHAR(100) DEFAULT NULL,
    company_website VARCHAR(255) DEFAULT NULL,
    job_posting_url VARCHAR(500) DEFAULT NULL,
    recruiter_name VARCHAR(120) DEFAULT NULL,
    recruiter_email VARCHAR(160) DEFAULT NULL,
    recruiter_contact VARCHAR(60) DEFAULT NULL,
    status ENUM('Wishlist', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn') NOT NULL DEFAULT 'Applied',
    priority ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
    personal_notes TEXT DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_applications_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_apps_user_status (user_id, status),
    INDEX idx_apps_user_company (user_id, company_name),
    INDEX idx_apps_user_title (user_id, job_title),
    INDEX idx_apps_user_app_date (user_id, application_date),
    INDEX idx_apps_user_deadline (user_id, application_deadline),
    INDEX idx_apps_user_emp_type (user_id, employment_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Application Status History Table
CREATE TABLE IF NOT EXISTS application_status_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    user_id INT NOT NULL,
    old_status VARCHAR(30) DEFAULT NULL,
    new_status VARCHAR(30) NOT NULL,
    note VARCHAR(255) DEFAULT NULL,
    changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_history_application
        FOREIGN KEY (application_id) REFERENCES job_applications(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_history_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_history_app (application_id, changed_at),
    INDEX idx_history_user (user_id, changed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Interviews Table
CREATE TABLE IF NOT EXISTS interviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    user_id INT NOT NULL,
    round_name VARCHAR(120) NOT NULL,
    round_number INT NOT NULL DEFAULT 1,
    interview_type ENUM('Phone', 'Video', 'Technical', 'Behavioral', 'On-site', 'Panel', 'Take-home') NOT NULL DEFAULT 'Video',
    scheduled_at DATETIME NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 45,
    interviewer_name VARCHAR(120) DEFAULT NULL,
    interviewer_email VARCHAR(160) DEFAULT NULL,
    interviewer_role VARCHAR(120) DEFAULT NULL,
    meeting_link_or_location VARCHAR(255) DEFAULT NULL,
    preparation_notes TEXT DEFAULT NULL,
    feedback_notes TEXT DEFAULT NULL,
    status ENUM('Scheduled', 'Completed', 'Cancelled', 'Rescheduled') NOT NULL DEFAULT 'Scheduled',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_interviews_application
        FOREIGN KEY (application_id) REFERENCES job_applications(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_interviews_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_interviews_user_sched (user_id, scheduled_at),
    INDEX idx_interviews_user_status (user_id, status),
    INDEX idx_interviews_app (application_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Reminders Table
CREATE TABLE IF NOT EXISTS reminders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    application_id INT DEFAULT NULL,
    interview_id INT DEFAULT NULL,
    title VARCHAR(180) NOT NULL,
    description TEXT DEFAULT NULL,
    due_at DATETIME NOT NULL,
    reminder_type ENUM('Deadline', 'Interview', 'Follow-up', 'General') NOT NULL DEFAULT 'Follow-up',
    is_completed TINYINT(1) NOT NULL DEFAULT 0,
    completed_at DATETIME DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_reminders_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_reminders_application
        FOREIGN KEY (application_id) REFERENCES job_applications(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_reminders_interview
        FOREIGN KEY (interview_id) REFERENCES interviews(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_reminders_user_due (user_id, due_at, is_completed)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    application_id INT DEFAULT NULL,
    interview_id INT DEFAULT NULL,
    reminder_id INT DEFAULT NULL,
    category ENUM('interview', 'deadline', 'reminder', 'status_update', 'system') NOT NULL DEFAULT 'system',
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    severity ENUM('info', 'warning', 'urgent', 'success') NOT NULL DEFAULT 'info',
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    event_key VARCHAR(120) DEFAULT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_notifications_application
        FOREIGN KEY (application_id) REFERENCES job_applications(id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_notifications_interview
        FOREIGN KEY (interview_id) REFERENCES interviews(id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_notifications_reminder
        FOREIGN KEY (reminder_id) REFERENCES reminders(id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    UNIQUE INDEX uq_notifications_user_event (user_id, event_key),
    INDEX idx_notifications_user_read (user_id, is_read, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
