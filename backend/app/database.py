from typing import Generator
from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings

settings = get_settings()

connect_args = {}
engine_kwargs = {"pool_pre_ping": True, "future": True}

if settings.database_mode.lower() != "mysql":
    settings.resolved_sqlite_path.parent.mkdir(parents=True, exist_ok=True)
    connect_args = {"check_same_thread": False}
else:
    engine_kwargs["pool_recycle"] = 1800
    if settings.mysql_ssl:
        connect_args = {"ssl_disabled": False}

engine = create_engine(
    settings.sqlalchemy_database_url,
    connect_args=connect_args,
    **engine_kwargs,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_db_connection() -> dict:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {
            "connected": True,
            "mode": settings.database_mode.lower(),
            "target": settings.mysql_database if settings.database_mode.lower() == "mysql" else str(settings.resolved_sqlite_path.name),
            "message": (
                "Connected to MySQL 8.0 database."
                if settings.database_mode.lower() == "mysql"
                else "Connected to local SQLite preview database. Set DATABASE_MODE=mysql in backend/.env to connect MySQL 8.0."
            ),
        }
    except Exception as exc:
        return {
            "connected": False,
            "mode": settings.database_mode.lower(),
            "target": settings.mysql_database if settings.database_mode.lower() == "mysql" else str(settings.resolved_sqlite_path.name),
            "message": f"Database connection failed: {exc}",
        }
