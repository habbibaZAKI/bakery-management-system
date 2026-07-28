from functools import wraps

from flask import jsonify, session

from app.models import Employee


def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if "employee_id" not in session:
            return jsonify({"error": "Authentication required"}), 401
        return f(*args, **kwargs)

    return wrapper


def manager_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if "employee_id" not in session:
            return jsonify({"error": "Authentication required"}), 401
        employee = Employee.query.get(session["employee_id"])
        if employee is None or employee.role.name != "manager":
            return jsonify({"error": "Manager access required"}), 403
        return f(*args, **kwargs)

    return wrapper
