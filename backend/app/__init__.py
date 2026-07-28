from flask import Flask
from flask_cors import CORS

from app.extensions import db, migrate
from app.routes import register_routes


def create_app(config_object="config.Config"):
    app = Flask(__name__)
    app.config.from_object(config_object)

    db.init_app(app)
    migrate.init_app(app, db)
    CORS(app, supports_credentials=True, origins=app.config["CORS_ORIGINS"])

    register_routes(app)

    from app import models  # noqa: F401  (ensure models are registered with SQLAlchemy)

    return app
