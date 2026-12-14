import os
import sys
from urllib.parse import quote_plus
import pymysql
from dotenv import load_dotenv

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
sys.path.insert(0, BACKEND_DIR)
load_dotenv(os.path.join(BACKEND_DIR, ".env"))


def ensure_database(db_name):
    conn = pymysql.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        charset="utf8mb4",
    )
    try:
        with conn.cursor() as cur:
            cur.execute(
                f"CREATE DATABASE IF NOT EXISTS `{db_name}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
        conn.commit()
    finally:
        conn.close()


def init_schema():
    main_db = os.getenv("DB_NAME", "job_application_tracker")
    test_db = os.getenv("TEST_DB_NAME", "job_application_tracker_test")
    ensure_database(main_db)
    ensure_database(test_db)

    from app import create_app
    from app.extensions import db

    app = create_app("development")
    with app.app_context():
        db.create_all()
        print(f"Database tables initialized successfully in `{main_db}`.")


if __name__ == "__main__":
    init_schema()
