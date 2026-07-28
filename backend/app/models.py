from datetime import date

from werkzeug.security import check_password_hash, generate_password_hash

from app.extensions import db


class Role(db.Model):
    __tablename__ = "roles"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), unique=True, nullable=False)
    permissions = db.Column(db.JSON, nullable=False, default=list)

    employees = db.relationship("Employee", back_populates="role")


class Employee(db.Model):
    __tablename__ = "employees"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role_id = db.Column(db.Integer, db.ForeignKey("roles.id"), nullable=False)
    phone = db.Column(db.String(30))
    hire_date = db.Column(db.Date, default=date.today)
    is_active = db.Column(db.Boolean, nullable=False, default=True)

    role = db.relationship("Role", back_populates="employees")
    shifts_worked = db.relationship(
        "Shift", foreign_keys="Shift.employee_id", back_populates="employee"
    )
    shifts_created = db.relationship(
        "Shift", foreign_keys="Shift.created_by", back_populates="creator"
    )

    def set_password(self, password: str) -> None:
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role.name,
            "phone": self.phone,
            "hire_date": self.hire_date.isoformat() if self.hire_date else None,
            "is_active": self.is_active,
        }


class Shift(db.Model):
    __tablename__ = "shifts"

    VALID_STATUSES = ("scheduled", "completed", "cancelled")

    id = db.Column(db.Integer, primary_key=True)
    employee_id = db.Column(db.Integer, db.ForeignKey("employees.id"), nullable=False)
    created_by = db.Column(db.Integer, db.ForeignKey("employees.id"), nullable=False)
    shift_date = db.Column(db.Date, nullable=False)
    start_time = db.Column(db.Time, nullable=False)
    end_time = db.Column(db.Time, nullable=False)
    status = db.Column(db.String(20), nullable=False, default="scheduled")

    employee = db.relationship(
        "Employee", foreign_keys=[employee_id], back_populates="shifts_worked"
    )
    creator = db.relationship(
        "Employee", foreign_keys=[created_by], back_populates="shifts_created"
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "employee_id": self.employee_id,
            "employee_name": self.employee.name if self.employee else None,
            "created_by": self.created_by,
            "shift_date": self.shift_date.isoformat(),
            "start_time": self.start_time.isoformat(),
            "end_time": self.end_time.isoformat(),
            "status": self.status,
        }
