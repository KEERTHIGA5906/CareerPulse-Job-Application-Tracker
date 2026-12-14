from flask import jsonify
from sqlalchemy.exc import SQLAlchemyError
from werkzeug.exceptions import HTTPException


class ApiError(Exception):
    def __init__(self, message, status_code=400, errors=None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.errors = errors or {}


def register_error_handlers(app):
    @app.errorhandler(ApiError)
    def handle_api_error(err):
        payload = {"error": err.message, "status": err.status_code}
        if err.errors:
            payload["details"] = err.errors
        return jsonify(payload), err.status_code

    @app.errorhandler(HTTPException)
    def handle_http_error(err):
        return jsonify({"error": err.description or err.name, "status": err.code}), err.code

    @app.errorhandler(SQLAlchemyError)
    def handle_db_error(err):
        app.logger.exception("Database error occurred: %s", err)
        return jsonify({"error": "A database error occurred.", "status": 500}), 500

    @app.errorhandler(Exception)
    def handle_unexpected_error(err):
        app.logger.exception("Unhandled error occurred: %s", err)
        return jsonify({"error": "An unexpected internal error occurred.", "status": 500}), 500
