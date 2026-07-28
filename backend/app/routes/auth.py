from flask import Blueprint, jsonify, request, session

from app.decorators import login_required
from app.models import Employee

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    employee = Employee.query.filter_by(email=email).first()
    if employee is None or not employee.check_password(password):
        return jsonify({"error": "Invalid email or password"}), 401

    if not employee.is_active:
        return jsonify({"error": "This account has been deactivated"}), 403

    session["employee_id"] = employee.id
    return jsonify(employee.to_dict())


@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"message": "Logged out"})


@auth_bp.route("/me", methods=["GET"])
@login_required
def me():
    employee = Employee.query.get(session["employee_id"])
    return jsonify(employee.to_dict())
