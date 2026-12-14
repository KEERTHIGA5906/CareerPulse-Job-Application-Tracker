from datetime import datetime, timezone
from app.extensions import db


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    application_id = db.Column(
        db.Integer,
        db.ForeignKey("job_applications.id", ondelete="SET NULL"),
        nullable=True,
    )
    interview_id = db.Column(
        db.Integer,
        db.ForeignKey("interviews.id", ondelete="SET NULL"),
        nullable=True,
    )
    reminder_id = db.Column(
        db.Integer,
        db.ForeignKey("reminders.id", ondelete="SET NULL"),
        nullable=True,
    )
    category = db.Column(
        db.Enum("interview", "deadline", "reminder", "status_update", "system", name="notif_category_enum"),
        nullable=False,
        default="system",
    )
    title = db.Column(db.String(180), nullable=False)
    message = db.Column(db.Text, nullable=False)
    severity = db.Column(
        db.Enum("info", "warning", "urgent", "success", name="notif_severity_enum"),
        nullable=False,
        default="info",
    )
    is_read = db.Column(db.Boolean, nullable=False, default=False)
    event_key = db.Column(db.String(120), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    __table_args__ = (db.UniqueConstraint("user_id", "event_key", name="uq_notifications_user_event"),)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "application_id": self.application_id,
            "interview_id": self.interview_id,
            "reminder_id": self.reminder_id,
            "category": self.category,
            "title": self.title,
            "message": self.message,
            "severity": self.severity,
            "is_read": bool(self.is_read),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
