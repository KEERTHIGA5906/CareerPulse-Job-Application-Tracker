from datetime import datetime, timezone
from app.extensions import db


class JobApplication(db.Model):
    __tablename__ = "job_applications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    company_name = db.Column(db.String(150), nullable=False)
    job_title = db.Column(db.String(150), nullable=False)
    job_description = db.Column(db.Text, nullable=True)
    job_location = db.Column(db.String(150), nullable=True)
    employment_type = db.Column(
        db.Enum("Full-time", "Part-time", "Internship", "Contract", "Freelance", name="employment_type_enum"),
        nullable=False,
        default="Full-time",
    )
    work_mode = db.Column(
        db.Enum("Remote", "Hybrid", "On-site", name="work_mode_enum"),
        nullable=False,
        default="Hybrid",
    )
    salary_range = db.Column(db.String(100), nullable=True)
    application_date = db.Column(db.Date, nullable=False)
    application_deadline = db.Column(db.Date, nullable=True)
    application_source = db.Column(db.String(100), nullable=True)
    company_website = db.Column(db.String(255), nullable=True)
    job_posting_url = db.Column(db.String(500), nullable=True)
    recruiter_name = db.Column(db.String(120), nullable=True)
    recruiter_email = db.Column(db.String(160), nullable=True)
    recruiter_contact = db.Column(db.String(60), nullable=True)
    status = db.Column(
        db.Enum(
            "Wishlist",
            "Applied",
            "Assessment",
            "Interview",
            "Offer",
            "Rejected",
            "Withdrawn",
            name="application_status_enum",
        ),
        nullable=False,
        default="Applied",
    )
    priority = db.Column(
        db.Enum("Low", "Medium", "High", name="priority_enum"),
        nullable=False,
        default="Medium",
    )
    personal_notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
        onupdate=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
    )

    interviews = db.relationship("Interview", backref="application", lazy="dynamic", cascade="all, delete-orphan")
    reminders = db.relationship("Reminder", backref="application", lazy="dynamic", cascade="all, delete-orphan")
    status_history = db.relationship(
        "ApplicationStatusHistory",
        backref="application",
        lazy="dynamic",
        cascade="all, delete-orphan",
        order_by="ApplicationStatusHistory.changed_at.desc()",
    )

    def to_dict(self, include_relations=False):
        data = {
            "id": self.id,
            "user_id": self.user_id,
            "company_name": self.company_name,
            "job_title": self.job_title,
            "job_description": self.job_description,
            "job_location": self.job_location,
            "employment_type": self.employment_type,
            "work_mode": self.work_mode,
            "salary_range": self.salary_range,
            "application_date": self.application_date.isoformat() if self.application_date else None,
            "application_deadline": self.application_deadline.isoformat() if self.application_deadline else None,
            "application_source": self.application_source,
            "company_website": self.company_website,
            "job_posting_url": self.job_posting_url,
            "recruiter_name": self.recruiter_name,
            "recruiter_email": self.recruiter_email,
            "recruiter_contact": self.recruiter_contact,
            "status": self.status,
            "priority": self.priority,
            "personal_notes": self.personal_notes,
            "interview_count": self.interviews.count(),
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_relations:
            data["interviews"] = [
                iv.to_dict() for iv in self.interviews.order_by(db.text("scheduled_at ASC")).all()
            ]
            data["reminders"] = [
                rm.to_dict() for rm in self.reminders.order_by(db.text("due_at ASC")).all()
            ]
            data["status_history"] = [sh.to_dict() for sh in self.status_history.all()]
        return data


class ApplicationStatusHistory(db.Model):
    __tablename__ = "application_status_history"

    id = db.Column(db.Integer, primary_key=True)
    application_id = db.Column(
        db.Integer,
        db.ForeignKey("job_applications.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    old_status = db.Column(db.String(30), nullable=True)
    new_status = db.Column(db.String(30), nullable=False)
    note = db.Column(db.String(255), nullable=True)
    changed_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    def to_dict(self):
        return {
            "id": self.id,
            "application_id": self.application_id,
            "old_status": self.old_status,
            "new_status": self.new_status,
            "note": self.note,
            "changed_at": self.changed_at.isoformat() if self.changed_at else None,
        }
