from functools import lru_cache
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "AgriWise AI"
    app_env: str = "development"
    debug: bool = True
    secret_key: str = "dev-only-change-in-production-agriwise-ai-secret-key-2026"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173"

    # Database: "mysql" (production target) or "sqlite" (local preview fallback)
    database_mode: str = "sqlite"
    mysql_host: str = "127.0.0.1"
    mysql_port: int = 3306
    mysql_user: str = "agriwise_user"
    mysql_password: str = ""
    mysql_database: str = "agriwise_ai"
    mysql_ssl: bool = False
    sqlite_path: str = "./agriwise_dev.sqlite3"

    # AI Vision Model
    disease_model_path: str = "./ai_models/weights/efficientnet_b0_plant_disease.pt"
    disease_model_arch: str = "efficientnet_b0"
    class_names_path: str = "./ai_models/class_names.json"
    confidence_threshold: float = 0.65

    # Crop ML Model
    crop_model_path: str = "./ai_models/weights/crop_recommender_rf.joblib"

    # Gemini API
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"

    # Uploads & Rate Limiting
    max_upload_mb: int = 10
    rate_limit_per_minute: int = 120
    upload_dir: str = "./uploads"

    # Optional initial seed admin
    seed_admin_email: str = "admin@agriwise.ai"
    seed_admin_password: str = "ChangeMeAdmin123!"

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def resolved_upload_dir(self) -> Path:
        p = Path(self.upload_dir)
        return p if p.is_absolute() else (BASE_DIR / p).resolve()

    @property
    def resolved_disease_model_path(self) -> Path:
        p = Path(self.disease_model_path)
        return p if p.is_absolute() else (BASE_DIR / p).resolve()

    @property
    def resolved_class_names_path(self) -> Path:
        p = Path(self.class_names_path)
        return p if p.is_absolute() else (BASE_DIR / p).resolve()

    @property
    def resolved_crop_model_path(self) -> Path:
        p = Path(self.crop_model_path)
        return p if p.is_absolute() else (BASE_DIR / p).resolve()

    @property
    def resolved_sqlite_path(self) -> Path:
        p = Path(self.sqlite_path)
        return p if p.is_absolute() else (BASE_DIR / p).resolve()

    @property
    def sqlalchemy_database_url(self) -> str:
        if self.database_mode.lower() == "mysql":
            from urllib.parse import quote_plus
            pw = quote_plus(self.mysql_password)
            return (
                f"mysql+mysqlconnector://{self.mysql_user}:{pw}"
                f"@{self.mysql_host}:{self.mysql_port}/{self.mysql_database}?charset=utf8mb4"
            )
        return f"sqlite:///{self.resolved_sqlite_path.as_posix()}"


@lru_cache
def get_settings() -> Settings:
    return Settings()
