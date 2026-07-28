import os

from dotenv import load_dotenv

load_dotenv()


def _normalize_database_url(url: str) -> str:
    """Render/Railway/Heroku-style URLs use `postgres://` or plain `postgresql://`;
    SQLAlchemy with the psycopg3 driver needs the `postgresql+psycopg://` scheme."""
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


class Config:
    SECRET_KEY = os.environ["SECRET_KEY"]
    SQLALCHEMY_DATABASE_URI = _normalize_database_url(os.environ["DATABASE_URL"])
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SESSION_COOKIE_HTTPONLY = True

    IS_PRODUCTION = os.environ.get("FLASK_ENV") == "production"

    # Frontend and backend are cross-site in production (different domains on
    # Vercel/Render), which requires SameSite=None + Secure for the session
    # cookie to be sent at all. Locally, both run on http://localhost at
    # different ports, which only works with SameSite=Lax + Secure=False.
    SESSION_COOKIE_SAMESITE = "None" if IS_PRODUCTION else "Lax"
    SESSION_COOKIE_SECURE = IS_PRODUCTION

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",")
        if origin.strip()
    ]
