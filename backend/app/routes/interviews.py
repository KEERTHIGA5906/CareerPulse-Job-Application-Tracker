from datetime import datetime
from flask import Blueprint, g, jsonify, request
from app.extensions import db
from app.models.application import ApplicationStatusHistory, JobApplication
from app.models.interview import Interview
from app.services.notification_sync import create_status_notification
from app.utils.auth import jwt_required
from app.utils.errors import ApiError
from app.utils.validators import (
    INTERVIEW_STATUSES,
    INTERVIEW_TYPES,
    clean_str,
    parse_datetime,
    parse_positive_int,
    validate_enum,
    validate_optional_email,
)

interviews_bp = Blueprint("interviews", __name__, url_prefix="/api/interviews")


def _get_user_interview(interview_id, user_id):
    iv = Interview.query.filter_by(id=interview_id, user_id=user_id).first()
    if not iv:
        raise ApiError("Interview record not found.", 404)
    return iv


@interviews_bp.route("", methods=["GET"])
@jwt_required
def list_interviews():
    user_id = g.current_user.id
    query = Interview.query.filter_by(user_id=user_id)

    application_id = request.args.get("application_id")
    if application_id:
        query = query.filter(Interview.application_id == parse_positive_int(application_id, "application_id"))

    status = (request.args.get("status") or "").strip()
    if status and status != "All":
        query = query.filter(Interview.status == status)

    timeframe = (request.args.get("timeframe") or "").strip().lower()
    now = datetime.now()
    if timeframe == "upcoming":
        query = query.filter(Interview.scheduled_at >= now, Interview.status.in_(("Scheduled", "Rescheduled")))
    elif timeframe == "past":
        query = query.filter(Interview.scheduled_at < now)

    search = (request.args.get("search") or "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.join(JobApplication).filter(
            db.or_(
                JobApplication.company_name.ilike(pattern),
                JobApplication.job_title.ilike(pattern),
                Interview.round_name.ilike(pattern),
                Interview.interviewer_name.ilike(pattern),
            )
        )

    interviews = query.order_by(Interview.scheduled_at.asc()).all()
    return jsonify({"interviews": [iv.to_dict() for iv in interviews]}), 200


@interviews_bp.route("", methods=["POST"])
@jwt_required
def create_interview():
    data = request.get_json(silent=True) or {}
    user_id = g.current_user.id

    app_id = parse_positive_int(data.get("application_id"), "application_id")
    if not app_id:
        raise ApiError("Application selection is required.", 400, {"application_id": "Select a job application."})

    app_obj = JobApplication.query.filter_by(id=app_id, user_id=user_id).first()
    if not app_obj:
        raise ApiError("Linked job application not found.", 404)

    round_name = clean_str(data.get("round_name"), 120)
    if not round_name:
        raise ApiError("Interview round name is required.", 400, {"round_name": "Round name is required."})

    scheduled_at = parse_datetime(data.get("scheduled_at"), "scheduled_at", required=True)
    interview_type = validate_enum(data.get("interview_type"), INTERVIEW_TYPES, "interview_type", default="Video")
    status = validate_enum(data.get("status"), INTERVIEW_STATUSES, "status", default="Scheduled")
    round_number = parse_positive_int(data.get("round_number"), "round_number", default=1, minimum=1, maximum=20)
    duration = parse_positive_int(data.get("duration_minutes"), "duration_minutes", default=45, minimum=10, maximum=480)

    iv = Interview(
        application_id=app_obj.id,
        user_id=user_id,
        round_name=round_name,
        round_number=round_number,
        interview_type=interview_type,
        scheduled_at=scheduled_at,
        duration_minutes=duration,
        interviewer_name=clean_str(data.get("interviewer_name"), 120),
        interviewer_email=validate_optional_email(data.get("interviewer_email"), "interviewer_email"),
        interviewer_role=clean_str(data.get("interviewer_role"), 120),
        meeting_link_or_location=clean_str(data.get("meeting_link_or_location"), 255),
        preparation_notes=clean_str(data.get("preparation_notes")),
        feedback_notes=clean_str(data.get("feedback_notes")),
        status=status,
    )
    db.session.add(iv)

    # Automatically advance Wishlist/Applied/Assessment applications to Interview stage when scheduled
    if app_obj.status in ("Wishlist", "Applied", "Assessment") and status in ("Scheduled", "Rescheduled"):
        old_status = app_obj.status
        app_obj.status = "Interview"
        db.session.add(
            ApplicationStatusHistory(
                application_id=app_obj.id,
                user_id=user_id,
                old_status=old_status,
                new_status="Interview",
                note=f"Automatically updated on scheduling {round_name}",
            )
        )
        create_status_notification(user_id, app_obj, old_status, "Interview")

    db.session.commit()
    return jsonify({"message": "Interview scheduled successfully.", "interview": iv.to_dict()}), 201


@interviews_bp.route("/<int:interview_id>", methods=["GET"])
@jwt_required
def get_interview(interview_id):
    iv = _get_user_interview(interview_id, g.current_user.id)
    return jsonify({"interview": iv.to_dict()}), 200


@interviews_bp.route("/<int:interview_id>", methods=["PUT"])
@jwt_required
def update_interview(interview_id):
    iv = _get_user_interview(interview_id, g.current_user.id)
    data = request.get_json(silent=True) or {}

    if "application_id" in data:
        new_app_id = parse_positive_int(data.get("application_id"), "application_id")
        app_obj = JobApplication.query.filter_by(id=new_app_id, user_id=g.current_user.id).first()
        if not app_obj:
            raise ApiError("Linked job application not found.", 404)
        iv.application_id = app_obj.id

    if "round_name" in data:
        rn = clean_str(data.get("round_name"), 120)
        if not rn:
            raise ApiError("Round name cannot be empty.", 400, {"round_name": "Round name is required."})
        iv.round_name = rn
    if "round_number" in data:
        iv.round_number = parse_positive_int(data.get("round_number"), "round_number", default=1, minimum=1, maximum=20)
    if "interview_type" in data:
        iv.interview_type = validate_enum(data.get("interview_type"), INTERVIEW_TYPES, "interview_type")
    if "scheduled_at" in data:
        iv.scheduled_at = parse_datetime(data.get("scheduled_at"), "scheduled_at", required=True)
    if "duration_minutes" in data:
        iv.duration_minutes = parse_positive_int(
            data.get("duration_minutes"), "duration_minutes", default=45, minimum=10, maximum=480
        )
    if "interviewer_name" in data:
        iv.interviewer_name = clean_str(data.get("interviewer_name"), 120)
    if "interviewer_email" in data:
        iv.interviewer_email = validate_optional_email(data.get("interviewer_email"), "interviewer_email")
    if "interviewer_role" in data:
        iv.interviewer_role = clean_str(data.get("interviewer_role"), 120)
    if "meeting_link_or_location" in data:
        iv.meeting_link_or_location = clean_str(data.get("meeting_link_or_location"), 255)
    if "preparation_notes" in data:
        iv.preparation_notes = clean_str(data.get("preparation_notes"))
    if "feedback_notes" in data:
        iv.feedback_notes = clean_str(data.get("feedback_notes"))
    if "status" in data:
        iv.status = validate_enum(data.get("status"), INTERVIEW_STATUSES, "status")

    db.session.commit()
    return jsonify({"message": "Interview updated successfully.", "interview": iv.to_dict()}), 200


@interviews_bp.route("/<int:interview_id>/status", methods=["PATCH"])
@jwt_required
def update_interview_status(interview_id):
    iv = _get_user_interview(interview_id, g.current_user.id)
    data = request.get_json(silent=True) or {}
    iv.status = validate_enum(data.get("status"), INTERVIEW_STATUSES, "status")
    db.session.commit()
    return jsonify({"message": "Interview status updated.", "interview": iv.to_dict()}), 200


@interviews_bp.route("/<int:interview_id>", methods=["DELETE"])
@jwt_required
def delete_interview(interview_id):
    iv = _get_user_interview(interview_id, g.current_user.id)
    db.session.delete(iv)
    db.session.commit()
    return jsonify({"message": "Interview deleted successfully."}), 200
