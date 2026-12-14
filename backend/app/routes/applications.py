from datetime import date
from flask import Blueprint, g, jsonify, request
from sqlalchemy import asc, desc, or_
from app.extensions import db
from app.models.application import ApplicationStatusHistory, JobApplication
from app.services.notification_sync import create_status_notification
from app.utils.auth import jwt_required
from app.utils.errors import ApiError
from app.utils.validators import (
    APPLICATION_STATUSES,
    EMPLOYMENT_TYPES,
    PRIORITIES,
    WORK_MODES,
    clean_str,
    parse_date,
    parse_positive_int,
    validate_enum,
    validate_optional_email,
    validate_optional_url,
)

applications_bp = Blueprint("applications", __name__, url_prefix="/api/applications")


def _get_user_application(app_id, user_id):
    app_obj = JobApplication.query.filter_by(id=app_id, user_id=user_id).first()
    if not app_obj:
        raise ApiError("Job application not found.", 404)
    return app_obj


@applications_bp.route("", methods=["GET"])
@jwt_required
def list_applications():
    user_id = g.current_user.id
    query = JobApplication.query.filter_by(user_id=user_id)

    search = (request.args.get("search") or "").strip()
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                JobApplication.company_name.ilike(pattern),
                JobApplication.job_title.ilike(pattern),
                JobApplication.job_location.ilike(pattern),
            )
        )

    status = (request.args.get("status") or "").strip()
    if status and status != "All":
        query = query.filter(JobApplication.status == status)

    employment_type = (request.args.get("employment_type") or "").strip()
    if employment_type and employment_type != "All":
        query = query.filter(JobApplication.employment_type == employment_type)

    work_mode = (request.args.get("work_mode") or "").strip()
    if work_mode and work_mode != "All":
        query = query.filter(JobApplication.work_mode == work_mode)

    location = (request.args.get("location") or "").strip()
    if location:
        query = query.filter(JobApplication.job_location.ilike(f"%{location}%"))

    sort_by = (request.args.get("sort_by") or "application_date").strip()
    sort_dir = (request.args.get("sort_dir") or "desc").strip().lower()
    dir_fn = asc if sort_dir == "asc" else desc

    sort_columns = {
        "application_date": JobApplication.application_date,
        "company_name": JobApplication.company_name,
        "job_title": JobApplication.job_title,
        "application_deadline": JobApplication.application_deadline,
        "created_at": JobApplication.created_at,
        "updated_at": JobApplication.updated_at,
        "status": JobApplication.status,
    }
    col = sort_columns.get(sort_by, JobApplication.application_date)
    if sort_by == "application_deadline":
        # Push NULL deadlines to the end regardless of direction
        nulls_order = JobApplication.application_deadline.is_(None)
        query = query.order_by(asc(nulls_order), dir_fn(col), desc(JobApplication.id))
    else:
        query = query.order_by(dir_fn(col), desc(JobApplication.id))

    page = parse_positive_int(request.args.get("page"), "page", default=1, minimum=1, maximum=10000)
    per_page = parse_positive_int(request.args.get("per_page"), "per_page", default=10, minimum=1, maximum=100)

    paginated = query.paginate(page=page, per_page=per_page, error_out=False)

    # Distinct locations for filter dropdown
    locations_rows = (
        db.session.query(JobApplication.job_location)
        .filter(JobApplication.user_id == user_id, JobApplication.job_location.isnot(None), JobApplication.job_location != "")
        .distinct()
        .order_by(JobApplication.job_location.asc())
        .all()
    )

    return jsonify(
        {
            "applications": [item.to_dict() for item in paginated.items],
            "pagination": {
                "page": paginated.page,
                "per_page": paginated.per_page,
                "total": paginated.total,
                "pages": paginated.pages,
                "has_next": paginated.has_next,
                "has_prev": paginated.has_prev,
            },
            "filters": {
                "locations": [r[0] for r in locations_rows],
            },
        }
    ), 200


@applications_bp.route("", methods=["POST"])
@jwt_required
def create_application():
    data = request.get_json(silent=True) or {}
    company_name = clean_str(data.get("company_name"), 150)
    job_title = clean_str(data.get("job_title"), 150)

    errors = {}
    if not company_name:
        errors["company_name"] = "Company name is required."
    if not job_title:
        errors["job_title"] = "Job title is required."
    if errors:
        raise ApiError("Please provide required application fields.", 400, errors)

    status = validate_enum(data.get("status"), APPLICATION_STATUSES, "status", default="Applied")
    employment_type = validate_enum(
        data.get("employment_type"), EMPLOYMENT_TYPES, "employment_type", default="Full-time"
    )
    work_mode = validate_enum(data.get("work_mode"), WORK_MODES, "work_mode", default="Hybrid")
    priority = validate_enum(data.get("priority"), PRIORITIES, "priority", default="Medium")

    app_date = parse_date(data.get("application_date"), "application_date", default=date.today())
    deadline = parse_date(data.get("application_deadline"), "application_deadline", default=None)

    app_obj = JobApplication(
        user_id=g.current_user.id,
        company_name=company_name,
        job_title=job_title,
        job_description=clean_str(data.get("job_description")),
        job_location=clean_str(data.get("job_location"), 150),
        employment_type=employment_type,
        work_mode=work_mode,
        salary_range=clean_str(data.get("salary_range"), 100),
        application_date=app_date,
        application_deadline=deadline,
        application_source=clean_str(data.get("application_source"), 100),
        company_website=validate_optional_url(data.get("company_website"), "company_website"),
        job_posting_url=validate_optional_url(data.get("job_posting_url"), "job_posting_url"),
        recruiter_name=clean_str(data.get("recruiter_name"), 120),
        recruiter_email=validate_optional_email(data.get("recruiter_email"), "recruiter_email"),
        recruiter_contact=clean_str(data.get("recruiter_contact"), 60),
        status=status,
        priority=priority,
        personal_notes=clean_str(data.get("personal_notes")),
    )
    db.session.add(app_obj)
    db.session.flush()

    history = ApplicationStatusHistory(
        application_id=app_obj.id,
        user_id=g.current_user.id,
        old_status=None,
        new_status=status,
        note="Application created",
    )
    db.session.add(history)
    create_status_notification(g.current_user.id, app_obj, None, status)
    db.session.commit()

    return jsonify({"message": "Application created successfully.", "application": app_obj.to_dict(include_relations=True)}), 201


@applications_bp.route("/<int:app_id>", methods=["GET"])
@jwt_required
def get_application(app_id):
    app_obj = _get_user_application(app_id, g.current_user.id)
    return jsonify({"application": app_obj.to_dict(include_relations=True)}), 200


@applications_bp.route("/<int:app_id>", methods=["PUT"])
@jwt_required
def update_application(app_id):
    app_obj = _get_user_application(app_id, g.current_user.id)
    data = request.get_json(silent=True) or {}

    if "company_name" in data:
        company_name = clean_str(data.get("company_name"), 150)
        if not company_name:
            raise ApiError("Company name cannot be empty.", 400, {"company_name": "Company name is required."})
        app_obj.company_name = company_name

    if "job_title" in data:
        job_title = clean_str(data.get("job_title"), 150)
        if not job_title:
            raise ApiError("Job title cannot be empty.", 400, {"job_title": "Job title is required."})
        app_obj.job_title = job_title

    if "job_description" in data:
        app_obj.job_description = clean_str(data.get("job_description"))
    if "job_location" in data:
        app_obj.job_location = clean_str(data.get("job_location"), 150)
    if "employment_type" in data:
        app_obj.employment_type = validate_enum(data.get("employment_type"), EMPLOYMENT_TYPES, "employment_type")
    if "work_mode" in data:
        app_obj.work_mode = validate_enum(data.get("work_mode"), WORK_MODES, "work_mode")
    if "priority" in data:
        app_obj.priority = validate_enum(data.get("priority"), PRIORITIES, "priority")
    if "salary_range" in data:
        app_obj.salary_range = clean_str(data.get("salary_range"), 100)
    if "application_date" in data:
        app_obj.application_date = parse_date(data.get("application_date"), "application_date", required=True)
    if "application_deadline" in data:
        app_obj.application_deadline = parse_date(data.get("application_deadline"), "application_deadline", default=None)
    if "application_source" in data:
        app_obj.application_source = clean_str(data.get("application_source"), 100)
    if "company_website" in data:
        app_obj.company_website = validate_optional_url(data.get("company_website"), "company_website")
    if "job_posting_url" in data:
        app_obj.job_posting_url = validate_optional_url(data.get("job_posting_url"), "job_posting_url")
    if "recruiter_name" in data:
        app_obj.recruiter_name = clean_str(data.get("recruiter_name"), 120)
    if "recruiter_email" in data:
        app_obj.recruiter_email = validate_optional_email(data.get("recruiter_email"), "recruiter_email")
    if "recruiter_contact" in data:
        app_obj.recruiter_contact = clean_str(data.get("recruiter_contact"), 60)
    if "personal_notes" in data:
        app_obj.personal_notes = clean_str(data.get("personal_notes"))

    if "status" in data:
        new_status = validate_enum(data.get("status"), APPLICATION_STATUSES, "status")
        if new_status != app_obj.status:
            old_status = app_obj.status
            app_obj.status = new_status
            db.session.add(
                ApplicationStatusHistory(
                    application_id=app_obj.id,
                    user_id=g.current_user.id,
                    old_status=old_status,
                    new_status=new_status,
                    note=clean_str(data.get("status_note"), 255) or f"Status updated from {old_status} to {new_status}",
                )
            )
            create_status_notification(g.current_user.id, app_obj, old_status, new_status)

    db.session.commit()
    return jsonify({"message": "Application updated successfully.", "application": app_obj.to_dict(include_relations=True)}), 200


@applications_bp.route("/<int:app_id>/status", methods=["PATCH"])
@jwt_required
def update_application_status(app_id):
    app_obj = _get_user_application(app_id, g.current_user.id)
    data = request.get_json(silent=True) or {}
    new_status = validate_enum(data.get("status"), APPLICATION_STATUSES, "status")
    note = clean_str(data.get("note"), 255)

    if new_status != app_obj.status:
        old_status = app_obj.status
        app_obj.status = new_status
        db.session.add(
            ApplicationStatusHistory(
                application_id=app_obj.id,
                user_id=g.current_user.id,
                old_status=old_status,
                new_status=new_status,
                note=note or f"Moved from {old_status} to {new_status}",
            )
        )
        create_status_notification(g.current_user.id, app_obj, old_status, new_status)
        db.session.commit()

    return jsonify({"message": "Application status updated.", "application": app_obj.to_dict()}), 200


@applications_bp.route("/<int:app_id>", methods=["DELETE"])
@jwt_required
def delete_application(app_id):
    app_obj = _get_user_application(app_id, g.current_user.id)
    db.session.delete(app_obj)
    db.session.commit()
    return jsonify({"message": "Application deleted successfully."}), 200
