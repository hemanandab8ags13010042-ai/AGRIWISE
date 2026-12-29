"""
One-command migration tool: copy ALL local SQLite data (agriwise_dev.sqlite3)
into your configured cloud MySQL database (Aiven / TiDB Cloud / Railway / local MySQL).

Usage (from backend/):
  1. Set DATABASE_MODE=mysql and MYSQL_HOST, MYSQL_PORT, MYSQL_USER,
     MYSQL_PASSWORD, MYSQL_DATABASE (and MYSQL_SSL=true for Aiven/TiDB) in backend/.env
  2. Run:  .\\.venv\\Scripts\\python.exe migrate_sqlite_to_mysql.py
"""

import sys
from pathlib import Path
from urllib.parse import quote_plus

from sqlalchemy import create_engine, inspect, select, text

sys.path.insert(0, str(Path(__file__).resolve().parent))
from app.config import get_settings  # noqa: E402
from app.database import Base  # noqa: E402
import app.models  # noqa: E402, F401  (register all ORM tables)


def main():
    settings = get_settings()
    sqlite_path = settings.resolved_sqlite_path
    if not sqlite_path.exists():
        print(f"ERROR: SQLite file not found at {sqlite_path}")
        sys.exit(1)

    if not settings.mysql_host or not settings.mysql_user or not settings.mysql_password:
        print(
            "ERROR: Fill MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, "
            "MYSQL_DATABASE (and MYSQL_SSL=true if required by your cloud host) in backend/.env first."
        )
        sys.exit(1)

    pw = quote_plus(settings.mysql_password)
    mysql_url = (
        f"mysql+mysqlconnector://{settings.mysql_user}:{pw}"
        f"@{settings.mysql_host}:{settings.mysql_port}/{settings.mysql_database}?charset=utf8mb4"
    )
    mysql_connect_args = {"ssl_disabled": False} if settings.mysql_ssl else {}

    src_engine = create_engine(f"sqlite:///{sqlite_path.as_posix()}", future=True)
    dst_engine = create_engine(
        mysql_url,
        connect_args=mysql_connect_args,
        pool_pre_ping=True,
        future=True,
    )

    print(f"Source SQLite : {sqlite_path.name}")
    print(f"Target MySQL  : {settings.mysql_host}:{settings.mysql_port}/{settings.mysql_database} (ssl={settings.mysql_ssl})")

    # Verify target connection & create schema
    with dst_engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    Base.metadata.create_all(bind=dst_engine)

    src_tables = set(inspect(src_engine).get_table_names())
    # sorted_tables respects FK dependency order automatically
    ordered_tables = [t for t in Base.metadata.sorted_tables if t.name in src_tables]

    with src_engine.connect() as src_conn, dst_engine.begin() as dst_conn:
        # Disable FK checks briefly during bulk copy to tolerate optional nullable/legacy links
        dst_conn.execute(text("SET FOREIGN_KEY_CHECKS = 0"))
        try:
            for table in ordered_tables:
                rows = src_conn.execute(select(table)).mappings().all()
                if not rows:
                    print(f"  {table.name:<24} 0 rows (skipped)")
                    continue
                inserted = 0
                for row in rows:
                    data = dict(row)
                    # Check if PK already exists (safe to re-run!)
                    pk_cols = list(table.primary_key.columns)
                    if pk_cols:
                        conds = [col == data[col.name] for col in pk_cols if col.name in data]
                        if conds:
                            exists = dst_conn.execute(select(pk_cols[0]).where(*conds)).first()
                            if exists:
                                continue
                    dst_conn.execute(table.insert().values(**data))
                    inserted += 1
                print(f"  {table.name:<24} copied {inserted}/{len(rows)} row(s)")
        finally:
            dst_conn.execute(text("SET FOREIGN_KEY_CHECKS = 1"))

    print("\nMigration complete! Both localhost and Render can now share this MySQL database.")


if __name__ == "__main__":
    main()
