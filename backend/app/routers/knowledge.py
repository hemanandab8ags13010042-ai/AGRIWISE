from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Crop, Disease, User
from app.schemas import CropOut, DiseaseOut
from app.security import get_current_user

router = APIRouter(prefix="/api/knowledge", tags=["Agricultural Knowledge Base"])


@router.get("/crops", response_model=list[CropOut])
def list_crops(
    search: Optional[str] = None,
    category: Optional[str] = None,
    model_supported: Optional[bool] = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Crop)
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(or_(Crop.name.ilike(like), Crop.description.ilike(like), Crop.scientific_name.ilike(like)))
    if category and category.lower() != "all":
        q = q.filter(Crop.category.ilike(category.strip()))
    if model_supported is not None:
        q = q.filter(Crop.model_supported.is_(model_supported))
    return q.order_by(Crop.name.asc()).all()


@router.get("/crops/{crop_id}", response_model=CropOut)
def get_crop(crop_id: int, _current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    crop = db.query(Crop).filter(Crop.id == crop_id).first()
    if not crop:
        raise HTTPException(status_code=404, detail="Crop not found.")
    return crop


@router.get("/diseases", response_model=list[DiseaseOut])
def list_diseases(
    search: Optional[str] = None,
    crop_id: Optional[int] = None,
    crop_name: Optional[str] = None,
    pathogen_type: Optional[str] = None,
    severity: Optional[str] = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Disease).join(Crop)
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(or_(Disease.name.ilike(like), Disease.summary.ilike(like), Crop.name.ilike(like)))
    if crop_id is not None:
        q = q.filter(Disease.crop_id == crop_id)
    if crop_name and crop_name.lower() != "all":
        q = q.filter(Crop.name.ilike(crop_name.strip()))
    if pathogen_type and pathogen_type.lower() != "all":
        q = q.filter(Disease.pathogen_type.ilike(pathogen_type.strip()))
    if severity and severity.lower() != "all":
        q = q.filter(Disease.severity_level.ilike(severity.strip()))

    rows = q.order_by(Crop.name.asc(), Disease.name.asc()).all()
    out = []
    for r in rows:
        item = DiseaseOut.model_validate(r)
        item.crop_name = r.crop.name if r.crop else None
        out.append(item)
    return out


@router.get("/diseases/{disease_id}", response_model=DiseaseOut)
def get_disease(disease_id: int, _current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.query(Disease).filter(Disease.id == disease_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Disease record not found.")
    out = DiseaseOut.model_validate(row)
    out.crop_name = row.crop.name if row.crop else None
    return out
