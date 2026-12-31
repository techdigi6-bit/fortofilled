import os

BASE_DIR = os.path.abspath(os.path.dirname(os.path.dirname(__file__)))
IS_VERCEL = bool(os.environ.get("VERCEL"))
DEFAULT_DATA_DIR = "/tmp" if IS_VERCEL else BASE_DIR


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "absenku-hrd-dev-secret-2026")
    DATABASE = os.environ.get("ABSEN_DB_PATH", os.path.join(DEFAULT_DATA_DIR, "absen.db"))
    UPLOAD_FOLDER = os.environ.get(
        "ABSEN_UPLOAD_FOLDER", os.path.join(DEFAULT_DATA_DIR, "uploads", "selfies")
    )
    MAX_CONTENT_LENGTH = 8 * 1024 * 1024  # 8 MB max request payload
    MAX_SELFIE_BYTES = 5 * 1024 * 1024  # 5 MB max selfie file
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
