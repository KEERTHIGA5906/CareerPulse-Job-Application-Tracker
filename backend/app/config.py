import os
from datetime import timedelta
from urllib.parse import parse_qs, quote_plus, urlencode, urlparse, urlunparse
from dotenv import load_dotenv

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
load_dotenv(os.path.join(BASE_DIR, ".env"))


def _clean_db_url(raw_url):
    """Normalize mysql:// URLs for PyMySQL and strip unsupported ssl-mode query params."""
    if raw_url.startswith("mysql://"):
        raw_url = "mysql+pymysql://" + raw_url[len("mysql://"):]
    parsed = urlparse(raw_url)
    qs = parse_qs(parsed.query, keep_blank_values=True)
    ssl_requested = False
    for key in ("ssl-mode", "sslmode", "ssl"):
        if key in qs:
            val = "".join(qs.pop(key)).lower()
            if val in ("required", "require", "true", "1", "verify_ca", "verify_identity"):
                ssl_requested = True
    if "charset" not in qs:
        qs["charset"] = ["utf8mb4"]
    new_query = urlencode(qs, doseq=True)
    cleaned = urlunparse(parsed._replace(query=new_query))
    return cleaned, ssl_requested


def build_mysql_uri(db_name_override=None):
    db_url = os.getenv("DATABASE_URL")
    if db_url and not db_name_override:
        cleaned, _ = _clean_db_url(db_url)
        return cleaned

    host = os.getenv("DB_HOST", "127.0.0.1")
    port = os.getenv("DB_PORT", "3306")
    user = quote_plus(os.getenv("DB_USER", "root"))
    password = quote_plus(os.getenv("DB_PASSWORD", ""))
    db_name = db_name_override or os.getenv("DB_NAME", "job_application_tracker")

    auth = f"{user}:{password}" if password else user
    return f"mysql+pymysql://{auth}@{host}:{port}/{db_name}?charset=utf8mb4"


def build_engine_options():
    opts = {
        "pool_pre_ping": True,
        "pool_recycle": 240,
    }
    db_url = os.getenv("DATABASE_URL", "")
    _, url_ssl = _clean_db_url(db_url) if db_url else ("", False)
    ssl_env = os.getenv("DB_SSL", "").strip().lower() in ("1", "true", "yes", "required")
    if ssl_env or url_ssl:
        ca_path = os.getenv("DB_SSL_CA")
        if ca_path and os.path.exists(ca_path):
            opts["connect_args"] = {"ssl": {"ca": ca_path}}
        else:
            opts["connect_args"] = {"ssl": {"ssl_mode": "PREFERRED"}}
    return opts


class BaseConfig:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-jwt-secret-change-in-production")
    JWT_EXPIRES_HOURS = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_HOURS", "24"))
    JWT_EXPIRES_DELTA = timedelta(hours=JWT_EXPIRES_HOURS)
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = build_engine_options()
    FRONTEND_URL = os.getenv("FRONTEND_ORIGIN") or os.getenv("FRONTEND_URL", "http://localhost:5173")
    JSON_SORT_KEYS = False


class DevelopmentConfig(BaseConfig):
    ENV_NAME = "development"
    DEBUG = True
    SQLALCHEMY_DATABASE_URI = build_mysql_uri()


class TestingConfig(BaseConfig):
    ENV_NAME = "testing"
    TESTING = True
    SQLALCHEMY_DATABASE_URI = build_mysql_uri(
        os.getenv("TEST_DB_NAME", "job_application_tracker_test")
    )


class ProductionConfig(BaseConfig):
    ENV_NAME = "production"
    DEBUG = False
    SQLALCHEMY_DATABASE_URI = build_mysql_uri()


CONFIG_MAP = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}
