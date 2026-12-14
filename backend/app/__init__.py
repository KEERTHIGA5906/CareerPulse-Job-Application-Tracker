import os
from flask import Flask
from flask_cors import CORS
from app.config import CONFIG_MAP
from app.extensions import db
from app.routes import register_blueprints
from app.utils.errors import register_error_handlers


def create_app(config_name=None):
    env_name = config_name or os.getenv("FLASK_ENV", "development")
    config_cls = CONFIG_MAP.get(env_name, CONFIG_MAP["development"])

    app = Flask(__name__)
    app.config.from_object(config_cls)

    db.init_app(app)

    raw_origins = (
        os.getenv("CORS_ORIGINS")
        or os.getenv("FRONTEND_ORIGIN")
        or app.config.get("FRONTEND_URL", "*")
    )
    allowed_origins = [
        origin.strip().rstrip("/")
        for origin in raw_origins.split(",")
        if origin.strip()
    ]
    CORS(
        app,
        resources={r"/api/*": {"origins": allowed_origins if allowed_origins else "*"}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    )

    register_blueprints(app)
    register_error_handlers(app)

    return app
