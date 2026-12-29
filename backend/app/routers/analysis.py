import uuid
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from ai_models.preprocess import ALLOWED_EXTENSIONS, validate_and_load_image
from app.config import get_settings
from app.database import get_db
from app.models import PlantAnalysis, SavedReport, User
from app.schemas import SaveReportRequest
from app.security import get_current_user
from app.services.ai_vision import vision_service
from app.utils_images import image_to_data_url

router = APIRouter(prefix="/api/analysis", tags=["AI Crop Doctor & Vision"])
settings = get_settings()


def _serialize_analysis(row: PlantAnalysis) -> dict:
    return {
        "id": row.id,
        "user_id": row.user_id,
        "crop_id": row.crop_id,
        "disease_id": row.disease_id,
        "analysis_type": row.analysis_type,
        "image_filename": row.image_filename,
        "image_url": row.image_data or f"/uploads/{row.image_filename}",
        "image_width": row.image_width,
        "image_height": row.image_height,
        "image_format": row.image_format,
        "model_status": row.model_status,
        "model_name": row.model_name,
        "predicted_crop": row.predicted_crop,
        "predicted_disease": row.predicted_disease,
        "health_status": row.health_status,
        "confidence_score": row.confidence_score,
        "severity_estimate": row.severity_estimate,
        "is_uncertain": row.is_uncertain,
        "top_predictions": row.top_predictions or [],
        "image_diagnostics": row.image_diagnostics or {},
        "visible_observations": row.visible_observations or [],
        "recommendations": row.recommendations_json or {},
        "notes": row.notes,
        "is_saved": row.is_saved,
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }


@router.get("/model-status")
def model_status():
    return vision_service.get_status()


@router.post("/analyze")
async def analyze_plant_image(
    file: UploadFile = File(...),
    analysis_type: str = Form("crop_doctor"),
    notes: Optional[str] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if analysis_type not in {"crop_doctor", "crop_identification", "disease_detection"}:
        analysis_type = "crop_doctor"

    orig_name = file.filename or "upload.jpg"
    ext = Path(orig_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file extension. Upload JPG, JPEG, PNG, or WEBP.",
        )

    raw_bytes = await file.read()
    try:
        image, metadata = validate_and_load_image(raw_bytes, max_mb=settings.max_upload_mb)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    upload_dir = settings.resolved_upload_dir
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_filename = f"{uuid.uuid4().hex}.jpg"
    save_path = upload_dir / safe_filename
    image.save(save_path, format="JPEG", quality=92)

    result = vision_service.analyze(image, db, analysis_type=analysis_type)

    record = PlantAnalysis(
        user_id=current_user.id,
        crop_id=result.get("crop_id"),
        disease_id=result.get("disease_id"),
        analysis_type=analysis_type,
        image_filename=safe_filename,
        image_path=str(save_path),
        image_data=image_to_data_url(image),
        image_width=metadata["width"],
        image_height=metadata["height"],
        image_format=metadata["format"],
        model_status=result["model_status"],
        model_name=result.get("model_name"),
        predicted_crop=result.get("predicted_crop"),
        predicted_disease=result.get("predicted_disease"),
        health_status=result["health_status"],
        confidence_score=result.get("confidence_score"),
        severity_estimate=result.get("severity_estimate"),
        is_uncertain=bool(result.get("is_uncertain", False)),
        top_predictions=result.get("top_predictions", []),
        image_diagnostics=result.get("image_diagnostics", {}),
        visible_observations=result.get("visible_observations", []),
        recommendations_json=result.get("recommendations", {}),
        notes=notes,
        is_saved=False,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    payload = _serialize_analysis(record)
    payload["pipeline_stages"] = result.get("pipeline_stages", [])
    payload["condition_screening"] = result.get("condition_screening", [])
    payload["xai_heatmap"] = result.get("xai_heatmap")
    payload["disclaimer"] = result.get("disclaimer", "")
    payload["setup_instructions"] = result.get("setup_instructions")
    payload["file_size_kb"] = metadata["file_size_kb"]
    return payload


@router.get("/history")
def list_analyses(
    analysis_type: Optional[str] = None,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(PlantAnalysis).filter(PlantAnalysis.user_id == current_user.id)
    if analysis_type:
        q = q.filter(PlantAnalysis.analysis_type == analysis_type)
    rows = q.order_by(PlantAnalysis.created_at.desc()).limit(min(limit, 200)).all()
    return [_serialize_analysis(r) for r in rows]


@router.get("/{analysis_id}")
def get_analysis(
    analysis_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.query(PlantAnalysis).filter(PlantAnalysis.id == analysis_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    if row.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You do not have access to this record.")
    return _serialize_analysis(row)


@router.post("/{analysis_id}/save", status_code=status.HTTP_201_CREATED)
def save_report(
    analysis_id: int,
    payload: SaveReportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.query(PlantAnalysis).filter(PlantAnalysis.id == analysis_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    if row.user_id is not None and row.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Cannot save another user's analysis.")
    if row.user_id is None:
        row.user_id = current_user.id

    existing = (
        db.query(SavedReport)
        .filter(SavedReport.user_id == current_user.id, SavedReport.analysis_id == analysis_id)
        .first()
    )
    if existing:
        existing.title = payload.title.strip()
        existing.farmer_notes = payload.farmer_notes
        row.is_saved = True
        db.commit()
        return {"id": existing.id, "message": "Saved report updated."}

    report = SavedReport(
        user_id=current_user.id,
        analysis_id=analysis_id,
        title=payload.title.strip(),
        farmer_notes=payload.farmer_notes,
    )
    row.is_saved = True
    db.add(report)
    db.commit()
    db.refresh(report)
    return {"id": report.id, "message": "Diagnosis report saved to your account."}


@router.delete("/{analysis_id}")
def delete_analysis(
    analysis_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.query(PlantAnalysis).filter(PlantAnalysis.id == analysis_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    if row.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You do not have permission to delete this record.")
    db.delete(row)
    db.commit()
    return {"message": "Analysis deleted."}
