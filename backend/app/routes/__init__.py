from app.routes.analytics import analytics_bp
from app.routes.applications import applications_bp
from app.routes.auth import auth_bp
from app.routes.health import health_bp
from app.routes.interviews import interviews_bp
from app.routes.notifications import notifications_bp
from app.routes.profile import profile_bp
from app.routes.reminders import reminders_bp


def register_blueprints(app):
    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(profile_bp)
    app.register_blueprint(applications_bp)
    app.register_blueprint(interviews_bp)
    app.register_blueprint(reminders_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(analytics_bp)
