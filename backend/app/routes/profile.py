from flask import Blueprint, g, jsonify, request
from app.extensions import db
from app.utils.auth import jwt_required
from app.utils.errors import ApiError
from app.utils.validators import (
    THEME_PREFERENCES,
    clean_str,
    parse_positive_int,
    validate_enum,
)

profile_bp = Blueprint("profile", __name__, url_prefix="/api/profile")


@profile_bp.route("", methods=["GET"])
@jwt_required
def get_profile():
    return jsonify({"user": g.current_user.to_dict()}), 200


@profile_bp.route("", methods=["PUT"])
@jwt_required
def update_profile():
    data = request.get_json(silent=True) or {}
    user = g.current_user

    if "full_name" in data:
        name = clean_str(data.get("full_name"), 120)
        if not name or len(name) < 2:
            raise ApiError("Full name must be at least 2 characters.", 400, {"full_name": "Invalid full name."})
        user.full_name = name

    if "phone" in data:
        user.phone = clean_str(data.get("phone"), 30)
    if "location" in data:
        user.location = clean_str(data.get("location"), 120)
    if "target_role" in data:
        user.target_role = clean_str(data.get("target_role"), 120)
    if "bio" in data:
        user.bio = clean_str(data.get("bio"), 2000)
    if "avatar_color" in data:
        color = clean_str(data.get("avatar_color"), 20)
        if color:
            user.avatar_color = color
    if "theme_preference" in data:
        user.theme_preference = validate_enum(
            data.get("theme_preference"), THEME_PREFERENCES, "theme_preference", default="light"
        )
    if "email_notifications" in data:
        user.email_notifications = bool(data.get("email_notifications"))
    if "deadline_reminder_days" in data:
        user.deadline_reminder_days = parse_positive_int(
            data.get("deadline_reminder_days"), "deadline_reminder_days", default=3, minimum=1, maximum=30
        )

    db.session.commit()
    return jsonify({"message": "Profile updated successfully.", "user": user.to_dict()}), 200


@profile_bp.route("/password", methods=["PUT"])
@jwt_required
def change_password():
    data = request.get_json(silent=True) or {}
    user = g.current_user
    current_password = data.get("current_password") or ""
    new_password = data.get("new_password") or ""

    if not current_password or not user.check_password(current_password):
        raise ApiError("Current password is incorrect.", 400, {"current_password": "Incorrect password."})
    if len(new_password) < 6:
        raise ApiError(
            "New password must be at least 6 characters long.",
            400,
            {"new_password": "Minimum 6 characters required."},
        )
    if current_password == new_password:
        raise ApiError("New password must differ from current password.", 400)

    user.set_password(new_password)
    db.session.commit()
    return jsonify({"message": "Password changed successfully."}), 200
