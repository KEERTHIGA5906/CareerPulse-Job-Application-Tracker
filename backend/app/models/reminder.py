from datetime import datetime, timezone
from app.extensions import db


class Reminder(db.Model):
    __tablename__ = "reminders"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    application_id = db.Column(
        db.Integer,
        db.ForeignKey("job_applications.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    interview_id = db.Column(
        db.Integer,
        db.ForeignKey("interviews.id", ondelete="CASCADE"),
        nullable=True,
    )
    title = db.Column(db.String(180), nullable=False)
    description = db.Column(db.Text, nullable=True)
    due_at = db.Column(db.DateTime, nullable=False)
    reminder_type = db.Column(
        db.Enum("Deadline", "Interview", "Follow-up", "General", name="reminder_type_enum"),
        nullable=False,
        default="Follow-up",
    )
    is_completed = db.Column(db.Boolean, nullable=False, default=False)
    completed_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
        onupdate=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
    )

    def to_dict(self):
        now = datetime.now()
        is_overdue = bool(not self.is_completed and self.due_at and self.due_at < now)
        return {
            "id": self.id,
            "user_id": self.user_id,
            "application_id": self.application_id,
            "interview_id": self.interview_id,
            "company_name": self.application.company_name if self.application else None,
            "job_title": self.application.job_title if self.application else None,
            "title": self.title,
            "description": self.description,
            "due_at": self.due_at.isoformat() if self.due_at else None,
            "reminder_type": self.reminder_type,
            "is_completed": bool(self.is_completed),
            "is_overdue": is_overdue,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
