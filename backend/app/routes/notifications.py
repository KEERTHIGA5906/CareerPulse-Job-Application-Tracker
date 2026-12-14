from flask import Blueprint, g, jsonify, request
from app.extensions import db
from app.models.notification import Notification
from app.services.notification_sync import sync_user_notifications
from app.utils.auth import jwt_required
from app.utils.errors import ApiError

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")


@notifications_bp.route("", methods=["GET"])
@jwt_required
def list_notifications():
    user = g.current_user
    sync_user_notifications(user)

    query = Notification.query.filter_by(user_id=user.id)
    unread_only = request.args.get("unread_only", "").lower() == "true"
    if unread_only:
        query = query.filter(Notification.is_read.is_(False))

    category = (request.args.get("category") or "").strip()
    if category and category != "all":
        query = query.filter(Notification.category == category)

    items = query.order_by(Notification.is_read.asc(), Notification.created_at.desc()).limit(100).all()
    unread_count = Notification.query.filter_by(user_id=user.id, is_read=False).count()

    return jsonify(
        {
            "notifications": [n.to_dict() for n in items],
            "unread_count": unread_count,
        }
    ), 200


@notifications_bp.route("/<int:notif_id>/read", methods=["PATCH"])
@jwt_required
def mark_read(notif_id):
    notif = Notification.query.filter_by(id=notif_id, user_id=g.current_user.id).first()
    if not notif:
        raise ApiError("Notification not found.", 404)
    notif.is_read = True
    db.session.commit()
    return jsonify({"message": "Notification marked as read.", "notification": notif.to_dict()}), 200


@notifications_bp.route("/read-all", methods=["PATCH"])
@jwt_required
def mark_all_read():
    Notification.query.filter_by(user_id=g.current_user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return jsonify({"message": "All notifications marked as read."}), 200


@notifications_bp.route("/<int:notif_id>", methods=["DELETE"])
@jwt_required
def delete_notification(notif_id):
    notif = Notification.query.filter_by(id=notif_id, user_id=g.current_user.id).first()
    if not notif:
        raise ApiError("Notification not found.", 404)
    db.session.delete(notif)
    db.session.commit()
    return jsonify({"message": "Notification deleted."}), 200
