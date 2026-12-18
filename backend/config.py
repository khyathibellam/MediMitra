import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
DATABASE_DIR = BASE_DIR / "database"
DATABASE_DIR.mkdir(parents=True, exist_ok=True)

# Load environment variables from backend/.env if present
load_dotenv(BASE_DIR / ".env")


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY") or secrets.token_hex(32)
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL",
        f"sqlite:///{DATABASE_DIR / 'medimitra.db'}",
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    MODEL_PATH = Path(
        os.environ.get("MODEL_PATH", str(BASE_DIR / "ml" / "diabetes_model.pkl"))
    )
    FRONTEND_ORIGINS = [
        origin.strip()
        for origin in os.environ.get(
            "FRONTEND_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174",
        ).split(",")
        if origin.strip()
    ]
    TOKEN_SALT = "medimitra-auth-token-v1"
    TOKEN_EXPIRES_DEFAULT = 60 * 60 * 24  # 24 hours
    TOKEN_EXPIRES_REMEMBER = 60 * 60 * 24 * 7  # 7 days
