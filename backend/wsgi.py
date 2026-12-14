import os
from waitress import serve
from app import create_app
from app.extensions import db

app = create_app(os.getenv("FLASK_ENV", "production"))

with app.app_context():
    db.create_all()

if __name__ == "__main__":
    host = os.getenv("BACKEND_HOST", "0.0.0.0")
    port = int(os.getenv("PORT") or os.getenv("BACKEND_PORT", "5000"))
    print(f"Starting CareerPulse production WSGI server on http://{host}:{port}")
    serve(app, host=host, port=port, threads=6)
