from datetime import date, datetime, timedelta
from app.extensions import db
from app.models.application import JobApplication
from app.models.interview import Interview
from app.models.notification import Notification
from app.models.reminder import Reminder

ACTIVE_DEADLINE_STATUSES = ("Wishlist", "Applied", "Assessment")


def _upsert_notification(user_id, event_key, **kwargs):
    if event_key:
        existing = Notification.query.filter_by(user_id=user_id, event_key=event_key).first()
        if existing:
            return False
    notif = Notification(user_id=user_id, event_key=event_key, **kwargs)
    db.session.add(notif)
    return True


def sync_user_notifications(user):
    """Generate real-time in-app alerts for upcoming interviews, deadlines, and overdue tasks."""
    now = datetime.now()
    today = date.today()
    horizon_days = max(1, min(int(user.deadline_reminder_days or 3), 30))
    created_any = False

    # 1. Upcoming interviews in next 48 hours
    upcoming_window = now + timedelta(hours=48)
    upcoming_interviews = (
        Interview.query.filter(
            Interview.user_id == user.id,
            Interview.status.in_(("Scheduled", "Rescheduled")),
            Interview.scheduled_at >= now - timedelta(hours=1),
            Interview.scheduled_at <= upcoming_window,
        ).all()
    )
    for iv in upcoming_interviews:
        app_obj = iv.application
        company = app_obj.company_name if app_obj else "Company"
        role = app_obj.job_title if app_obj else "Role"
        hours_left = (iv.scheduled_at - now).total_seconds() / 3600
        severity = "urgent" if hours_left <= 12 else "warning"
        when_str = iv.scheduled_at.strftime("%b %d at %I:%M %p")
        event_key = f"iv-upcoming-{iv.id}-{iv.scheduled_at.strftime('%Y%m%d%H%M')}"
        added = _upsert_notification(
            user.id,
            event_key,
            application_id=iv.application_id,
            interview_id=iv.id,
            category="interview",
            title=f"Upcoming Interview: {company}",
            message=f"{iv.round_name} ({iv.interview_type}) for {role} is scheduled for {when_str}.",
            severity=severity,
        )
        created_any = created_any or added

    # 2. Application deadlines (upcoming & overdue)
    deadline_cutoff = today + timedelta(days=horizon_days)
    deadline_apps = (
        JobApplication.query.filter(
            JobApplication.user_id == user.id,
            JobApplication.status.in_(ACTIVE_DEADLINE_STATUSES),
            JobApplication.application_deadline.isnot(None),
            JobApplication.application_deadline <= deadline_cutoff,
        ).all()
    )
    for app_obj in deadline_apps:
        dl = app_obj.application_deadline
        days_diff = (dl - today).days
        if days_diff < 0:
            event_key = f"dl-overdue-{app_obj.id}-{dl.isoformat()}"
            title = f"Overdue Deadline: {app_obj.company_name}"
            msg = f"Application deadline for {app_obj.job_title} passed {abs(days_diff)} day(s) ago ({dl.isoformat()})."
            severity = "urgent"
        elif days_diff == 0:
            event_key = f"dl-today-{app_obj.id}-{dl.isoformat()}"
            title = f"Deadline Today: {app_obj.company_name}"
            msg = f"Application deadline for {app_obj.job_title} is today ({dl.isoformat()})."
            severity = "urgent"
        else:
            event_key = f"dl-soon-{app_obj.id}-{dl.isoformat()}"
            title = f"Upcoming Deadline: {app_obj.company_name}"
            msg = f"Application deadline for {app_obj.job_title} is in {days_diff} day(s) ({dl.isoformat()})."
            severity = "warning"

        added = _upsert_notification(
            user.id,
            event_key,
            application_id=app_obj.id,
            category="deadline",
            title=title,
            message=msg,
            severity=severity,
        )
        created_any = created_any or added

    # 3. Overdue or due-within-24h incomplete reminders
    due_cutoff = now + timedelta(hours=24)
    due_reminders = (
        Reminder.query.filter(
            Reminder.user_id == user.id,
            Reminder.is_completed.is_(False),
            Reminder.due_at <= due_cutoff,
        ).all()
    )
    for rem in due_reminders:
        is_overdue = rem.due_at < now
        if is_overdue:
            event_key = f"rem-overdue-{rem.id}-{rem.due_at.strftime('%Y%m%d%H%M')}"
            title = f"Overdue Task: {rem.title}"
            msg = f"Task was due on {rem.due_at.strftime('%b %d at %I:%M %p')}."
            severity = "urgent"
        else:
            event_key = f"rem-due-{rem.id}-{rem.due_at.strftime('%Y%m%d%H%M')}"
            title = f"Reminder Due Soon: {rem.title}"
            msg = f"Task is due on {rem.due_at.strftime('%b %d at %I:%M %p')}."
            severity = "warning"

        added = _upsert_notification(
            user.id,
            event_key,
            application_id=rem.application_id,
            interview_id=rem.interview_id,
            reminder_id=rem.id,
            category="reminder",
            title=title,
            message=msg,
            severity=severity,
        )
        created_any = created_any or added

    if created_any:
        db.session.commit()


def create_status_notification(user_id, application, old_status, new_status):
    severity = "success" if new_status == "Offer" else ("info" if new_status != "Rejected" else "warning")
    msg = (
        f"{application.company_name} ({application.job_title}) moved from {old_status} to {new_status}."
        if old_status
        else f"Added application for {application.job_title} at {application.company_name} ({new_status})."
    )
    notif = Notification(
        user_id=user_id,
        application_id=application.id,
        category="status_update",
        title=f"Status Updated: {new_status}",
        message=msg,
        severity=severity,
        is_read=False,
        event_key=None,
    )
    db.session.add(notif)
