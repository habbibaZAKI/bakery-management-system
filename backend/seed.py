import os

from app import create_app
from app.extensions import db
from app.models import Employee, Role

MANAGER_NAME = os.environ.get("SEED_MANAGER_NAME", "Test Manager")
MANAGER_EMAIL = os.environ.get("SEED_MANAGER_EMAIL", "manager@bakery.test")
MANAGER_PASSWORD = os.environ.get("SEED_MANAGER_PASSWORD", "password123")

app = create_app()

with app.app_context():
    manager_role = Role.query.filter_by(name="manager").first()
    if manager_role is None:
        manager_role = Role(name="manager", permissions=["manage_employees", "manage_shifts"])
        db.session.add(manager_role)

    employee_role = Role.query.filter_by(name="employee").first()
    if employee_role is None:
        employee_role = Role(name="employee", permissions=["view_own_shifts"])
        db.session.add(employee_role)

    db.session.commit()

    manager = Employee.query.filter_by(email=MANAGER_EMAIL).first()
    if manager is None:
        manager = Employee(name=MANAGER_NAME, email=MANAGER_EMAIL, role=manager_role)
        manager.set_password(MANAGER_PASSWORD)
        db.session.add(manager)
        db.session.commit()
        print(f"Created {MANAGER_EMAIL}")
        if MANAGER_PASSWORD == "password123":
            print("WARNING: using the default seed password — set SEED_MANAGER_PASSWORD in production")
    else:
        print(f"{MANAGER_EMAIL} already exists")
