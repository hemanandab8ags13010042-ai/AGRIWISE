"""
Safely add image_data (LONGTEXT) to plant_analyses, chat_history, and aerial_analyses
in Aiven MySQL and backfill all existing local backend/uploads/*.jpg images as
compact base64 JPEG data URIs so images load permanently on both localhost and Render.
"""

import sys
from pathlib import Path
from PIL import Image
from sqlalchemy import inspect, text

sys.path.insert(0, str(Path(__file__).resolve().parent))
from app.config import get_settings  # noqa: E402
from app.database import SessionLocal, engine  # noqa: E402
from app.models import AerialAnalysis, ChatHistory, PlantAnalysis  # noqa: E402
from app.utils_images import image_to_data_url  # noqa: E402


def ensure_column(table_name: str, col_name: str):
    insp = inspect(engine)
    cols = {c["name"] for c in insp.get_columns(table_name)}
    if col_name not in cols:
        col_type = "LONGTEXT NULL" if engine.dialect.name == "mysql" else "TEXT"
        with engine.begin() as conn:
            conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_type}"))
        print(f"Added column {table_name}.{col_name}")
    else:
        print(f"Column {table_name}.{col_name} already exists")


def backfill(model, label: str, upload_dir: Path):
    db = SessionLocal()
    updated = 0
    missing = 0
    try:
        rows = db.query(model).filter(model.image_filename.isnot(None)).all()
        for r in rows:
            if r.image_data:
                continue
            fpath = upload_dir / r.image_filename
            if not fpath.is_file():
                missing += 1
                continue
            with Image.open(fpath) as im:
                r.image_data = image_to_data_url(im, max_px=640, quality=78)
            updated += 1
        db.commit()
    finally:
        db.close()
    print(f"  {label:<18} backfilled={updated}, missing_local={missing}")


def main():
    settings = get_settings()
    upload_dir = settings.resolved_upload_dir
    print(f"Database mode : {settings.database_mode}")
    print(f"Uploads dir   : {upload_dir}")

    for tbl in ("plant_analyses", "chat_history", "aerial_analyses"):
        ensure_column(tbl, "image_data")

    backfill(PlantAnalysis, "plant_analyses", upload_dir)
    backfill(ChatHistory, "chat_history", upload_dir)
    backfill(AerialAnalysis, "aerial_analyses", upload_dir)
    print("Image backfill complete!")


if __name__ == "__main__":
    main()
