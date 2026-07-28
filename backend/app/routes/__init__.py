from app.routes.auth import auth_bp
from app.routes.employees import employees_bp
from app.routes.shifts import shifts_bp


def register_routes(app):
    app.register_blueprint(auth_bp)
    app.register_blueprint(employees_bp)
    app.register_blueprint(shifts_bp)
