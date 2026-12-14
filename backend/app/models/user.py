from datetime import datetime, timezone
from werkzeug.security import check_password_hash, generate_password_hash
from app.extensions import db


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    phone = db.Column(db.String(30), nullable=True)
    location = db.Column(db.String(120), nullable=True)
    target_role = db.Column(db.String(120), nullable=True)
    bio = db.Column(db.Text, nullable=True)
    avatar_color = db.Column(db.String(20), nullable=False, default="#4F46E5")
    theme_preference = db.Column(
        db.Enum("light", "dark", "system", name="theme_pref_enum"),
        nullable=False,
        default="light",
    )
    email_notifications = db.Column(db.Boolean, nullable=False, default=True)
    deadline_reminder_days = db.Column(db.Integer, nullable=False, default=3)
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    updated_at = db.Column(
        db.DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
        onupdate=lambda: datetime.now(timezone.utc).replace(tzinfo=None),
    )

    applications = db.relationship("JobApplication", backref="user", lazy="dynamic", cascade="all, delete-orphan")
    interviews = db.relationship("Interview", backref="user", lazy="dynamic", cascade="all, delete-orphan")
    reminders = db.relationship("Reminder", backref="user", lazy="dynamic", cascade="all, delete-orphan")
    notifications = db.relationship("Notification", backref="user", lazy="dynamic", cascade="all, delete-orphan")

    def set_password(self, raw_password):
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password):
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self):
        return {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "phone": self.phone,
            "location": self.location,
            "target_role": self.target_role,
            "bio": self.bio,
            "avatar_color": self.avatar_color,
            "theme_preference": self.theme_preference,
            "email_notifications": bool(self.email_notifications),
            "deadline_reminder_days": self.deadline_reminder_days,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
