from flask import Blueprint, g, jsonify, request
from app.extensions import db
from app.models.notification import Notification
from app.models.user import User
from app.utils.auth import generate_access_token, jwt_required
from app.utils.errors import ApiError
from app.utils.validators import clean_str, validate_email

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    full_name = clean_str(data.get("full_name"), 120)
    if not full_name or len(full_name) < 2:
        raise ApiError("Full name must be at least 2 characters.", 400, {"full_name": "Full name is required."})

    email = validate_email(data.get("email"), "email")
    password = data.get("password") or ""
    if len(password) < 6:
        raise ApiError(
            "Password must be at least 6 characters long.",
            400,
            {"password": "Minimum 6 characters required."},
        )

    existing = User.query.filter_by(email=email).first()
    if existing:
        raise ApiError("An account with this email already exists.", 409, {"email": "Email is already registered."})

    user = User(
        full_name=full_name,
        email=email,
        target_role=clean_str(data.get("target_role"), 120),
        location=clean_str(data.get("location"), 120),
    )
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    welcome = Notification(
        user_id=user.id,
        category="system",
        title="Welcome to CareerPulse",
        message="Start by adding your first job application or setting up follow-up reminders.",
        severity="info",
        is_read=False,
    )
    db.session.add(welcome)
    db.session.commit()

    token = generate_access_token(user.id)
    return jsonify({"message": "Registration successful.", "token": token, "user": user.to_dict()}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = validate_email(data.get("email"), "email")
    password = data.get("password") or ""
    if not password:
        raise ApiError("Password is required.", 400, {"password": "Password is required."})

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        raise ApiError("Invalid email or password.", 401)

    token = generate_access_token(user.id)
    return jsonify({"message": "Login successful.", "token": token, "user": user.to_dict()}), 200


@auth_bp.route("/logout", methods=["POST"])
@jwt_required
def logout():
    # Stateless JWT logout endpoint (client discards token; future revocation list hook ready)
    return jsonify({"message": "Logged out successfully."}), 200


@auth_bp.route("/me", methods=["GET"])
@jwt_required
def me():
    return jsonify({"user": g.current_user.to_dict()}), 200
