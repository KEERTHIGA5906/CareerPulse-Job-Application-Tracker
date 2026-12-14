import os
from app import create_app
from app.extensions import db

app = create_app()

if __name__ == "__main__":
    host = os.getenv("BACKEND_HOST", "0.0.0.0")
    port = int(os.getenv("BACKEND_PORT", "5000"))
    with app.app_context():
        db.create_all()
    app.run(host=host, port=port, debug=app.config.get("DEBUG", False))
