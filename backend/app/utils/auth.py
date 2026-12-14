from datetime import datetime, timezone
from functools import wraps
import jwt
from flask import current_app, g, request
from app.extensions import db
from app.models.user import User
from app.utils.errors import ApiError


def generate_access_token(user_id):
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": now + current_app.config["JWT_EXPIRES_DELTA"],
        "type": "access",
    }
    return jwt.encode(payload, current_app.config["JWT_SECRET_KEY"], algorithm="HS256")


def decode_access_token(token):
    try:
        payload = jwt.decode(
            token,
            current_app.config["JWT_SECRET_KEY"],
            algorithms=["HS256"],
        )
        return int(payload["sub"])
    except jwt.ExpiredSignatureError:
        raise ApiError("Session expired. Please sign in again.", 401)
    except (jwt.InvalidTokenError, KeyError, ValueError):
        raise ApiError("Invalid authentication token.", 401)


def jwt_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        token = None
        if auth_header.startswith("Bearer "):
            token = auth_header.split(" ", 1)[1].strip()
        elif request.args.get("token"):
            # Useful for authenticated CSV export download links
            token = request.args.get("token", "").strip()

        if not token:
            raise ApiError("Authentication required. Missing Bearer token.", 401)

        user_id = decode_access_token(token)
        user = db.session.get(User, user_id)
        if not user:
            raise ApiError("User account not found.", 401)

        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper
