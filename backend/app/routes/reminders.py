from datetime import datetime
from flask import Blueprint, g, jsonify, request
from app.extensions import db
from app.models.application import JobApplication
from app.models.reminder import Reminder
from app.utils.auth import jwt_required
from app.utils.errors import ApiError
from app.utils.validators import REMINDER_TYPES, clean_str, parse_datetime, parse_positive_int, validate_enum

reminders_bp = Blueprint("reminders", __name__, url_prefix="/api/reminders")


def _get_user_reminder(reminder_id, user_id):
    rem = Reminder.query.filter_by(id=reminder_id, user_id=user_id).first()
    if not rem:
        raise ApiError("Reminder not found.", 404)
    return rem


@reminders_bp.route("", methods=["GET"])
@jwt_required
def list_reminders():
    user_id = g.current_user.id
    query = Reminder.query.filter_by(user_id=user_id)

    status = (request.args.get("status") or "").strip().lower()
    if status == "pending":
        query = query.filter(Reminder.is_completed.is_(False))
    elif status == "completed":
        query = query.filter(Reminder.is_completed.is_(True))
    elif status == "overdue":
        query = query.filter(Reminder.is_completed.is_(False), Reminder.due_at < datetime.now())

    reminders = query.order_by(Reminder.is_completed.asc(), Reminder.due_at.asc()).all()
    return jsonify({"reminders": [r.to_dict() for r in reminders]}), 200


@reminders_bp.route("", methods=["POST"])
@jwt_required
def create_reminder():
    data = request.get_json(silent=True) or {}
    user_id = g.current_user.id

    title = clean_str(data.get("title"), 180)
    if not title:
        raise ApiError("Reminder title is required.", 400, {"title": "Title is required."})

    due_at = parse_datetime(data.get("due_at"), "due_at", required=True)
    reminder_type = validate_enum(data.get("reminder_type"), REMINDER_TYPES, "reminder_type", default="Follow-up")

    app_id = parse_positive_int(data.get("application_id"), "application_id", default=None)
    if app_id:
        app_obj = JobApplication.query.filter_by(id=app_id, user_id=user_id).first()
        if not app_obj:
            raise ApiError("Linked job application not found.", 404)

    rem = Reminder(
        user_id=user_id,
        application_id=app_id,
        title=title,
        description=clean_str(data.get("description")),
        due_at=due_at,
        reminder_type=reminder_type,
        is_completed=False,
    )
    db.session.add(rem)
    db.session.commit()
    return jsonify({"message": "Reminder created successfully.", "reminder": rem.to_dict()}), 201


@reminders_bp.route("/<int:reminder_id>", methods=["PUT"])
@jwt_required
def update_reminder(reminder_id):
    rem = _get_user_reminder(reminder_id, g.current_user.id)
    data = request.get_json(silent=True) or {}

    if "title" in data:
        title = clean_str(data.get("title"), 180)
        if not title:
            raise ApiError("Title cannot be empty.", 400)
        rem.title = title
    if "description" in data:
        rem.description = clean_str(data.get("description"))
    if "due_at" in data:
        rem.due_at = parse_datetime(data.get("due_at"), "due_at", required=True)
    if "reminder_type" in data:
        rem.reminder_type = validate_enum(data.get("reminder_type"), REMINDER_TYPES, "reminder_type")
    if "is_completed" in data:
        completed = bool(data.get("is_completed"))
        rem.is_completed = completed
        rem.completed_at = datetime.now() if completed else None

    db.session.commit()
    return jsonify({"message": "Reminder updated successfully.", "reminder": rem.to_dict()}), 200


@reminders_bp.route("/<int:reminder_id>/toggle", methods=["PATCH"])
@jwt_required
def toggle_reminder(reminder_id):
    rem = _get_user_reminder(reminder_id, g.current_user.id)
    rem.is_completed = not rem.is_completed
    rem.completed_at = datetime.now() if rem.is_completed else None
    db.session.commit()
    return jsonify({"message": "Reminder updated.", "reminder": rem.to_dict()}), 200


@reminders_bp.route("/<int:reminder_id>", methods=["DELETE"])
@jwt_required
def delete_reminder(reminder_id):
    rem = _get_user_reminder(reminder_id, g.current_user.id)
    db.session.delete(rem)
    db.session.commit()
    return jsonify({"message": "Reminder deleted successfully."}), 200
