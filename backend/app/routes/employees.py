from flask import Blueprint, jsonify, request, session

from app.decorators import login_required, manager_required
from app.extensions import db
from app.models import Employee, Role

employees_bp = Blueprint("employees", __name__, url_prefix="/api/employees")


@employees_bp.route("", methods=["POST"])
@manager_required
def create_employee():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role_name = data.get("role") or ""
    phone = data.get("phone")
    hire_date = data.get("hire_date")

    if not name or not email or not password or not role_name:
        return jsonify({"error": "name, email, password, and role are required"}), 400

    role = Role.query.filter_by(name=role_name).first()
    if role is None:
        return jsonify({"error": f"Unknown role '{role_name}'"}), 400

    if Employee.query.filter_by(email=email).first() is not None:
        return jsonify({"error": "An employee with that email already exists"}), 409

    employee = Employee(name=name, email=email, role=role, phone=phone)
    if hire_date:
        employee.hire_date = hire_date
    employee.set_password(password)

    db.session.add(employee)
    db.session.commit()

    return jsonify(employee.to_dict()), 201


@employees_bp.route("", methods=["GET"])
@manager_required
def list_employees():
    employees = Employee.query.order_by(Employee.name).all()
    return jsonify([employee.to_dict() for employee in employees])


@employees_bp.route("/<int:employee_id>", methods=["GET"])
@login_required
def get_employee(employee_id):
    current = Employee.query.get(session["employee_id"])
    if current.role.name != "manager" and current.id != employee_id:
        return jsonify({"error": "You can only view your own record"}), 403

    employee = Employee.query.get(employee_id)
    if employee is None:
        return jsonify({"error": "Employee not found"}), 404

    return jsonify(employee.to_dict())


@employees_bp.route("/<int:employee_id>", methods=["PATCH"])
@manager_required
def update_employee(employee_id):
    employee = Employee.query.get(employee_id)
    if employee is None:
        return jsonify({"error": "Employee not found"}), 404

    data = request.get_json(silent=True) or {}

    if "name" in data:
        employee.name = data["name"].strip()

    if "email" in data:
        new_email = data["email"].strip().lower()
        existing = Employee.query.filter_by(email=new_email).first()
        if existing is not None and existing.id != employee.id:
            return jsonify({"error": "An employee with that email already exists"}), 409
        employee.email = new_email

    if "phone" in data:
        employee.phone = data["phone"]

    if "hire_date" in data:
        employee.hire_date = data["hire_date"]

    if "role" in data:
        role = Role.query.filter_by(name=data["role"]).first()
        if role is None:
            return jsonify({"error": f"Unknown role '{data['role']}'"}), 400
        employee.role = role

    db.session.commit()
    return jsonify(employee.to_dict())


@employees_bp.route("/<int:employee_id>", methods=["DELETE"])
@manager_required
def deactivate_employee(employee_id):
    if session["employee_id"] == employee_id:
        return jsonify({"error": "You cannot deactivate your own account"}), 400

    employee = Employee.query.get(employee_id)
    if employee is None:
        return jsonify({"error": "Employee not found"}), 404

    employee.is_active = False
    db.session.commit()
    return jsonify(employee.to_dict())


@employees_bp.route("/<int:employee_id>/reactivate", methods=["POST"])
@manager_required
def reactivate_employee(employee_id):
    employee = Employee.query.get(employee_id)
    if employee is None:
        return jsonify({"error": "Employee not found"}), 404

    employee.is_active = True
    db.session.commit()
    return jsonify(employee.to_dict())
