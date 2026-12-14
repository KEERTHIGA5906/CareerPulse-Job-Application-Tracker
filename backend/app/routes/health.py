from flask import Blueprint, jsonify
from sqlalchemy import text
from app.extensions import db

health_bp = Blueprint("health", __name__)


@health_bp.route("/api/health", methods=["GET"])
def health_check():
    db_status = "connected"
    try:
        db.session.execute(text("SELECT 1"))
    except Exception:
        db_status = "disconnected"
    return jsonify(
        {
            "status": "ok" if db_status == "connected" else "degraded",
            "database": db_status,
            "service": "job-application-tracker-api",
        }
    ), (200 if db_status == "connected" else 503)
