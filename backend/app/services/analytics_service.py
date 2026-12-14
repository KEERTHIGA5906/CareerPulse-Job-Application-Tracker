from collections import defaultdict
from datetime import date, datetime, timedelta
from sqlalchemy import func
from app.extensions import db
from app.models.application import ApplicationStatusHistory, JobApplication
from app.models.interview import Interview
from app.models.reminder import Reminder
from app.utils.validators import APPLICATION_STATUSES


def _month_series(apps, months=8):
    today = date.today()
    buckets = []
    year = today.year
    month = today.month
    for _ in range(months):
        buckets.append(f"{year:04d}-{month:02d}")
        month -= 1
        if month == 0:
            month = 12
            year -= 1
    buckets.reverse()

    counts = defaultdict(lambda: {"applications": 0, "interviews": 0, "offers": 0})
    for app_obj in apps:
        if app_obj.application_date:
            key = app_obj.application_date.strftime("%Y-%m")
            counts[key]["applications"] += 1
            if app_obj.status in ("Interview", "Offer"):
                counts[key]["interviews"] += 1
            if app_obj.status == "Offer":
                counts[key]["offers"] += 1

    result = []
    for key in buckets:
        dt = datetime.strptime(key + "-01", "%Y-%m-%d")
        result.append(
            {
                "month": key,
                "label": dt.strftime("%b %Y"),
                "short_label": dt.strftime("%b"),
                "applications": counts[key]["applications"],
                "interviews": counts[key]["interviews"],
                "offers": counts[key]["offers"],
            }
        )
    return result


def compute_dashboard_data(user_id):
    apps = JobApplication.query.filter_by(user_id=user_id).all()
    now = datetime.now()
    today = date.today()

    status_counts = {status: 0 for status in APPLICATION_STATUSES}
    for app_obj in apps:
        status_counts[app_obj.status] = status_counts.get(app_obj.status, 0) + 1

    total_applications = len(apps)
    applied_jobs = status_counts["Applied"]
    offers_received = status_counts["Offer"]
    rejected_applications = status_counts["Rejected"]
    wishlist_count = status_counts["Wishlist"]
    assessment_count = status_counts["Assessment"]
    interview_stage_count = status_counts["Interview"]

    submitted_total = max(total_applications - wishlist_count, 0)
    # Count applications that reached interview stage (either currently Interview/Offer or have scheduled/completed interviews)
    interviewed_app_ids = {
        row[0]
        for row in db.session.query(Interview.application_id)
        .filter(Interview.user_id == user_id, Interview.status != "Cancelled")
        .distinct()
        .all()
    }
    apps_with_interview = sum(
        1
        for a in apps
        if a.status in ("Interview", "Offer") or a.id in interviewed_app_ids
    )

    upcoming_interviews_query = (
        Interview.query.filter(
            Interview.user_id == user_id,
            Interview.status.in_(("Scheduled", "Rescheduled")),
            Interview.scheduled_at >= now - timedelta(hours=1),
        )
        .order_by(Interview.scheduled_at.asc())
        .all()
    )
    interviews_scheduled_count = len(upcoming_interviews_query)

    success_rate = round((offers_received / submitted_total) * 100, 1) if submitted_total > 0 else 0.0
    interview_conversion_rate = (
        round((apps_with_interview / submitted_total) * 100, 1) if submitted_total > 0 else 0.0
    )
    interview_to_offer_rate = (
        round((offers_received / apps_with_interview) * 100, 1) if apps_with_interview > 0 else 0.0
    )

    recent_history = (
        db.session.query(ApplicationStatusHistory, JobApplication)
        .join(JobApplication, ApplicationStatusHistory.application_id == JobApplication.id)
        .filter(ApplicationStatusHistory.user_id == user_id)
        .order_by(ApplicationStatusHistory.changed_at.desc())
        .limit(8)
        .all()
    )
    recent_activity = [
        {
            "id": hist.id,
            "application_id": app_obj.id,
            "company_name": app_obj.company_name,
            "job_title": app_obj.job_title,
            "old_status": hist.old_status,
            "new_status": hist.new_status,
            "note": hist.note,
            "changed_at": hist.changed_at.isoformat() if hist.changed_at else None,
        }
        for hist, app_obj in recent_history
    ]

    upcoming_deadlines = (
        JobApplication.query.filter(
            JobApplication.user_id == user_id,
            JobApplication.status.in_(("Wishlist", "Applied", "Assessment")),
            JobApplication.application_deadline.isnot(None),
            JobApplication.application_deadline <= today + timedelta(days=14),
        )
        .order_by(JobApplication.application_deadline.asc())
        .limit(6)
        .all()
    )

    overdue_reminders_count = Reminder.query.filter(
        Reminder.user_id == user_id,
        Reminder.is_completed.is_(False),
        Reminder.due_at < now,
    ).count()

    overdue_deadlines_count = JobApplication.query.filter(
        JobApplication.user_id == user_id,
        JobApplication.status.in_(("Wishlist", "Applied", "Assessment")),
        JobApplication.application_deadline.isnot(None),
        JobApplication.application_deadline < today,
    ).count()

    return {
        "summary": {
            "total_applications": total_applications,
            "applied_jobs": applied_jobs,
            "assessment_count": assessment_count,
            "interview_stage_count": interview_stage_count,
            "interviews_scheduled": interviews_scheduled_count,
            "offers_received": offers_received,
            "rejected_applications": rejected_applications,
            "wishlist_count": wishlist_count,
            "success_rate": success_rate,
            "interview_conversion_rate": interview_conversion_rate,
            "interview_to_offer_rate": interview_to_offer_rate,
            "overdue_tasks": overdue_reminders_count + overdue_deadlines_count,
        },
        "status_distribution": [
            {"status": status, "count": status_counts[status]} for status in APPLICATION_STATUSES
        ],
        "monthly_activity": _month_series(apps, months=8),
        "upcoming_interviews": [iv.to_dict() for iv in upcoming_interviews_query[:6]],
        "upcoming_deadlines": [
            {
                "id": a.id,
                "company_name": a.company_name,
                "job_title": a.job_title,
                "status": a.status,
                "application_deadline": a.application_deadline.isoformat(),
                "is_overdue": a.application_deadline < today,
                "days_remaining": (a.application_deadline - today).days,
            }
            for a in upcoming_deadlines
        ],
        "recent_activity": recent_activity,
    }


def compute_analytics_data(user_id):
    dashboard = compute_dashboard_data(user_id)
    apps = JobApplication.query.filter_by(user_id=user_id).all()
    interviews = Interview.query.filter_by(user_id=user_id).all()

    company_counts = defaultdict(lambda: {"company": "", "total": 0, "interviews": 0, "offers": 0})
    work_mode_counts = defaultdict(int)
    employment_type_counts = defaultdict(int)
    source_counts = defaultdict(int)

    for a in apps:
        c = company_counts[a.company_name]
        c["company"] = a.company_name
        c["total"] += 1
        if a.status in ("Interview", "Offer"):
            c["interviews"] += 1
        if a.status == "Offer":
            c["offers"] += 1

        work_mode_counts[a.work_mode] += 1
        employment_type_counts[a.employment_type] += 1
        source_counts[a.application_source or "Direct / Other"] += 1

    top_companies = sorted(company_counts.values(), key=lambda x: (-x["total"], x["company"]))[:10]

    interview_by_type = defaultdict(int)
    interview_by_status = defaultdict(int)
    for iv in interviews:
        interview_by_type[iv.interview_type] += 1
        interview_by_status[iv.status] += 1

    return {
        "summary": dashboard["summary"],
        "by_status": dashboard["status_distribution"],
        "by_company": top_companies,
        "monthly_trends": _month_series(apps, months=12),
        "by_work_mode": [{"name": k, "count": v} for k, v in work_mode_counts.items()],
        "by_employment_type": [{"name": k, "count": v} for k, v in employment_type_counts.items()],
        "by_source": sorted(
            [{"source": k, "count": v} for k, v in source_counts.items()],
            key=lambda x: -x["count"],
        ),
        "interviews_summary": {
            "total": len(interviews),
            "by_type": [{"type": k, "count": v} for k, v in interview_by_type.items()],
            "by_status": [{"status": k, "count": v} for k, v in interview_by_status.items()],
        },
    }
