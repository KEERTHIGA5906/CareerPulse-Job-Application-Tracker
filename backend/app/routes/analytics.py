import csv
import io
from flask import Blueprint, Response, g, jsonify, request
from app.models.application import JobApplication
from app.services.analytics_service import compute_analytics_data, compute_dashboard_data
from app.services.notification_sync import sync_user_notifications
from app.utils.auth import jwt_required

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api")


@analytics_bp.route("/dashboard", methods=["GET"])
@jwt_required
def get_dashboard():
    sync_user_notifications(g.current_user)
    data = compute_dashboard_data(g.current_user.id)
    return jsonify(data), 200


@analytics_bp.route("/analytics", methods=["GET"])
@jwt_required
def get_analytics():
    data = compute_analytics_data(g.current_user.id)
    return jsonify(data), 200


@analytics_bp.route("/analytics/export", methods=["GET"])
@jwt_required
def export_csv():
    user_id = g.current_user.id
    query = JobApplication.query.filter_by(user_id=user_id)

    status = (request.args.get("status") or "").strip()
    if status and status != "All":
        query = query.filter(JobApplication.status == status)

    applications = query.order_by(JobApplication.application_date.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "ID",
            "Company Name",
            "Job Title",
            "Status",
            "Priority",
            "Employment Type",
            "Work Mode",
            "Location",
            "Salary Range",
            "Application Date",
            "Application Deadline",
            "Application Source",
            "Recruiter Name",
            "Recruiter Email",
            "Recruiter Contact",
            "Job Posting URL",
            "Personal Notes",
        ]
    )

    for a in applications:
        writer.writerow(
            [
                a.id,
                a.company_name,
                a.job_title,
                a.status,
                a.priority,
                a.employment_type,
                a.work_mode,
                a.job_location or "",
                a.salary_range or "",
                a.application_date.isoformat() if a.application_date else "",
                a.application_deadline.isoformat() if a.application_deadline else "",
                a.application_source or "",
                a.recruiter_name or "",
                a.recruiter_email or "",
                a.recruiter_contact or "",
                a.job_posting_url or "",
                (a.personal_notes or "").replace("\n", " "),
            ]
        )

    csv_content = output.getvalue()
    output.close()

    return Response(
        csv_content,
        mimetype="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": "attachment; filename=job_applications_report.csv",
            "Cache-Control": "no-store",
        },
    )
