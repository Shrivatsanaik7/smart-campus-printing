import os
from typing import List, Optional
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "Smart Campus Printing"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"

    # Security & JWT
    SECRET_KEY: str = "dev-insecure-secret-key-change-in-production-campus-print-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours for dev ease
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Database
    DATABASE_URL: str = Field(
        default="sqlite:///./campus_printing.db",
        description="PostgreSQL connection string e.g. postgresql://user:pass@localhost:5432/printdb, falls back to SQLite for local development."
    )

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ]

    # File Storage
    STORAGE_TYPE: str = "local"  # 'local' or 's3'
    UPLOAD_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../uploads"))
    MAX_UPLOAD_SIZE_MB: int = 50

    # Razorpay (Optional in Phase 1, configured for Phase 4)
    RAZORPAY_KEY_ID: Optional[str] = "rzp_test_placeholder"
    RAZORPAY_KEY_SECRET: Optional[str] = "rzp_secret_placeholder"

    # Agent Settings
    AGENT_HEARTBEAT_TIMEOUT_SECONDS: int = 45

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()

# Ensure uploads directory exists if local storage
if settings.STORAGE_TYPE == "local":
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
