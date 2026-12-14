from datetime import datetime, timezone
from app.extensions import db


class Interview(db.Model):
    __tablename__ = "interviews"

    id = db.Column(db.Integer, primary_key=True)
    application_id = db.Column(
        db.Integer,
        db.ForeignKey("job_applications.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    round_name = db.Column(db.String(120), nullable=False)
    round_number = db.Column(db.Integer, nullable=False, default=1)
    interview_type = db.Column(
        db.Enum("Phone", "Video", "Technical", "Behavioral", "On-site", "Panel", "Take-home", name="interview_type_enum"),
        nullable=False,
        default="Video",
    )
    scheduled_at = db.Column(db.DateTime, nullable=False)
    duration_minutes = db.Column(db.Integer, nullable=False, default=45)
    interviewer_name = db.Column(db.String(120), nullable=True)
    interviewer_email = db.Column(db.String(160), nullable=True)
    interviewer_role = db.Column(db.String(120), nullable=True)
    meeting_link_or_location = db.Column(db.String(255), nullable=True)
    preparation_notes = db.Column(db.Text, nullable=True)
    feedback_notes = db.Column(db.Text, nullable=True)
    status = db.Column(
        db.Enum("Scheduled", "Completed", "Cancelled", "Rescheduled", name="interview_status_enum"),
        nullable=False,
        default="Scheduled",
    )
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
        onupdate=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "application_id": self.application_id,
            "user_id": self.user_id,
            "company_name": self.application.company_name if self.application else None,
            "job_title": self.application.job_title if self.application else None,
            "round_name": self.round_name,
            "round_number": self.round_number,
            "interview_type": self.interview_type,
            "scheduled_at": self.scheduled_at.isoformat() if self.scheduled_at else None,
            "duration_minutes": self.duration_minutes,
            "interviewer_name": self.interviewer_name,
            "interviewer_email": self.interviewer_email,
            "interviewer_role": self.interviewer_role,
            "meeting_link_or_location": self.meeting_link_or_location,
            "preparation_notes": self.preparation_notes,
            "feedback_notes": self.feedback_notes,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
