from datetime import date, datetime, time

from flask import Blueprint, jsonify, request, session

from app.decorators import login_required, manager_required
from app.extensions import db
from app.models import Employee, Shift

shifts_bp = Blueprint("shifts", __name__, url_prefix="/api/shifts")

MIN_SHIFT_HOURS = 1
MAX_SHIFT_HOURS = 14


def parse_date(value):
    return date.fromisoformat(value)


def parse_time(value):
    for fmt in ("%H:%M:%S", "%H:%M"):
        try:
            return datetime.strptime(value, fmt).time()
        except ValueError:
            continue
    raise ValueError(f"Invalid time format: {value!r}")


def validate_shift_length(start_time: time, end_time: time):
    """Same-day shifts only: end must be after start, and 1-14 hours long."""
    dummy_date = date(2000, 1, 1)
    start_dt = datetime.combine(dummy_date, start_time)
    end_dt = datetime.combine(dummy_date, end_time)

    if end_dt <= start_dt:
        return "end_time must be after start_time (shifts cannot cross midnight)"

    hours = (end_dt - start_dt).total_seconds() / 3600
    if hours < MIN_SHIFT_HOURS or hours > MAX_SHIFT_HOURS:
        return f"Shift length must be between {MIN_SHIFT_HOURS} and {MAX_SHIFT_HOURS} hours (got {hours:g})"

    return None


def find_overlapping_shift(employee_id, shift_date, start_time, end_time, exclude_shift_id=None):
    query = Shift.query.filter(
        Shift.employee_id == employee_id,
        Shift.shift_date == shift_date,
        Shift.status != "cancelled",
        Shift.start_time < end_time,
        Shift.end_time > start_time,
    )
    if exclude_shift_id is not None:
        query = query.filter(Shift.id != exclude_shift_id)
    return query.first()


@shifts_bp.route("", methods=["POST"])
@manager_required
def create_shift():
    data = request.get_json(silent=True) or {}

    employee_id = data.get("employee_id")
    if not employee_id:
        return jsonify({"error": "employee_id is required"}), 400

    employee = Employee.query.get(employee_id)
    if employee is None:
        return jsonify({"error": "Employee not found"}), 404
    if not employee.is_active:
        return jsonify({"error": "Cannot schedule a shift for a deactivated employee"}), 400

    try:
        shift_date = parse_date(data.get("shift_date", ""))
        start_time = parse_time(data.get("start_time", ""))
        end_time = parse_time(data.get("end_time", ""))
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    length_error = validate_shift_length(start_time, end_time)
    if length_error:
        return jsonify({"error": length_error}), 400

    status = data.get("status", "scheduled")
    if status not in Shift.VALID_STATUSES:
        return jsonify({"error": f"status must be one of {Shift.VALID_STATUSES}"}), 400

    conflict = find_overlapping_shift(employee_id, shift_date, start_time, end_time)
    if conflict is not None:
        return jsonify({
            "error": "This shift overlaps with an existing shift for this employee",
            "conflicting_shift": conflict.to_dict(),
        }), 409

    shift = Shift(
        employee_id=employee_id,
        created_by=session["employee_id"],
        shift_date=shift_date,
        start_time=start_time,
        end_time=end_time,
        status=status,
    )
    db.session.add(shift)
    db.session.commit()

    return jsonify(shift.to_dict()), 201


@shifts_bp.route("", methods=["GET"])
@login_required
def list_shifts():
    current = Employee.query.get(session["employee_id"])

    query = Shift.query

    if current.role.name == "manager":
        employee_id = request.args.get("employee_id")
        if employee_id:
            try:
                query = query.filter(Shift.employee_id == int(employee_id))
            except ValueError:
                return jsonify({"error": "employee_id must be an integer"}), 400
    else:
        query = query.filter(Shift.employee_id == current.id)

    shift_date = request.args.get("shift_date")
    if shift_date:
        try:
            query = query.filter(Shift.shift_date == parse_date(shift_date))
        except ValueError as e:
            return jsonify({"error": str(e)}), 400

    shifts = query.order_by(Shift.shift_date, Shift.start_time).all()
    return jsonify([shift.to_dict() for shift in shifts])


@shifts_bp.route("/<int:shift_id>", methods=["GET"])
@login_required
def get_shift(shift_id):
    current = Employee.query.get(session["employee_id"])
    shift = Shift.query.get(shift_id)
    if shift is None:
        return jsonify({"error": "Shift not found"}), 404

    if current.role.name != "manager" and shift.employee_id != current.id:
        return jsonify({"error": "You can only view your own shifts"}), 403

    return jsonify(shift.to_dict())


@shifts_bp.route("/<int:shift_id>", methods=["PATCH"])
@manager_required
def update_shift(shift_id):
    shift = Shift.query.get(shift_id)
    if shift is None:
        return jsonify({"error": "Shift not found"}), 404

    data = request.get_json(silent=True) or {}

    employee_id = data.get("employee_id", shift.employee_id)
    if employee_id != shift.employee_id:
        employee = Employee.query.get(employee_id)
        if employee is None:
            return jsonify({"error": "Employee not found"}), 404
        if not employee.is_active:
            return jsonify({"error": "Cannot assign a shift to a deactivated employee"}), 400

    try:
        shift_date = parse_date(data["shift_date"]) if "shift_date" in data else shift.shift_date
        start_time = parse_time(data["start_time"]) if "start_time" in data else shift.start_time
        end_time = parse_time(data["end_time"]) if "end_time" in data else shift.end_time
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    length_error = validate_shift_length(start_time, end_time)
    if length_error:
        return jsonify({"error": length_error}), 400

    status = data.get("status", shift.status)
    if status not in Shift.VALID_STATUSES:
        return jsonify({"error": f"status must be one of {Shift.VALID_STATUSES}"}), 400

    conflict = find_overlapping_shift(
        employee_id, shift_date, start_time, end_time, exclude_shift_id=shift.id
    )
    if conflict is not None:
        return jsonify({
            "error": "This shift overlaps with an existing shift for this employee",
            "conflicting_shift": conflict.to_dict(),
        }), 409

    shift.employee_id = employee_id
    shift.shift_date = shift_date
    shift.start_time = start_time
    shift.end_time = end_time
    shift.status = status

    db.session.commit()
    return jsonify(shift.to_dict())


@shifts_bp.route("/<int:shift_id>", methods=["DELETE"])
@manager_required
def delete_shift(shift_id):
    shift = Shift.query.get(shift_id)
    if shift is None:
        return jsonify({"error": "Shift not found"}), 404

    db.session.delete(shift)
    db.session.commit()
    return jsonify({"message": "Shift deleted"})
