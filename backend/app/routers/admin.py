from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import check_db_connection, get_db
from app.models import (
    ContactMessage,
    Crop,
    CropRecommendation,
    Disease,
    PlantAnalysis,
    SystemSetting,
    User,
)
from app.schemas import AdminUserUpdate, CropCreate, DiseaseCreate, SystemSettingUpdate, UserOut
from app.security import require_admin
from app.services.ai_vision import vision_service
from app.services.crop_ml import crop_ml_service
from app.services.gemini_service import get_assistant_status

router = APIRouter(prefix="/api/admin", tags=["Admin Dashboard"])


@router.get("/overview")
def admin_overview(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    return {
        "counts": {
            "users": db.query(User).count(),
            "farmers": db.query(User).filter(User.role == "farmer").count(),
            "crops": db.query(Crop).count(),
            "diseases": db.query(Disease).count(),
            "analyses": db.query(PlantAnalysis).count(),
            "crop_recommendations": db.query(CropRecommendation).count(),
            "contact_messages": db.query(ContactMessage).count(),
        },
        "monitoring": {
            "database": check_db_connection(),
            "vision_model": vision_service.get_status(),
            "crop_model": crop_ml_service.get_status(),
            "gemini_assistant": get_assistant_status(),
        },
    }


@router.get("/users", response_model=list[UserOut])
def admin_list_users(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    return db.query(User).order_by(User.created_at.desc()).all()


@router.patch("/users/{user_id}", response_model=UserOut)
def admin_update_user(
    user_id: int,
    payload: AdminUserUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if payload.role in {"farmer", "admin"}:
        user.role = payload.role
    if payload.is_active is not None:
        user.is_active = payload.is_active
    db.commit()
    db.refresh(user)
    return user


@router.post("/crops", status_code=status.HTTP_201_CREATED)
def admin_create_crop(
    payload: CropCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if db.query(Crop).filter(Crop.name.ilike(payload.name.strip())).first():
        raise HTTPException(status_code=409, detail="Crop already exists.")
    crop = Crop(**payload.model_dump())
    db.add(crop)
    db.commit()
    db.refresh(crop)
    return crop


@router.delete("/crops/{crop_id}")
def admin_delete_crop(
    crop_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    crop = db.query(Crop).filter(Crop.id == crop_id).first()
    if not crop:
        raise HTTPException(status_code=404, detail="Crop not found.")
    db.delete(crop)
    db.commit()
    return {"message": "Crop deleted."}


@router.post("/diseases", status_code=status.HTTP_201_CREATED)
def admin_create_disease(
    payload: DiseaseCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if not db.query(Crop).filter(Crop.id == payload.crop_id).first():
        raise HTTPException(status_code=404, detail="Referenced crop does not exist.")
    disease = Disease(**payload.model_dump())
    db.add(disease)
    db.commit()
    db.refresh(disease)
    return disease


@router.delete("/diseases/{disease_id}")
def admin_delete_disease(
    disease_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    disease = db.query(Disease).filter(Disease.id == disease_id).first()
    if not disease:
        raise HTTPException(status_code=404, detail="Disease not found.")
    db.delete(disease)
    db.commit()
    return {"message": "Disease entry deleted."}


@router.get("/settings")
def admin_list_settings(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.query(SystemSetting).order_by(SystemSetting.setting_key.asc()).all()
    return [
        {
            "key": r.setting_key,
            "value": r.setting_value,
            "description": r.description,
            "updated_at": r.updated_at.isoformat() if r.updated_at else None,
        }
        for r in rows
    ]


@router.put("/settings/{setting_key}")
def admin_update_setting(
    setting_key: str,
    payload: SystemSettingUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    row = db.query(SystemSetting).filter(SystemSetting.setting_key == setting_key).first()
    if not row:
        row = SystemSetting(
            setting_key=setting_key,
            setting_value=payload.setting_value,
            description=payload.description,
        )
        db.add(row)
    else:
        row.setting_value = payload.setting_value
        if payload.description is not None:
            row.description = payload.description
    db.commit()
    return {"key": row.setting_key, "value": row.setting_value}


@router.get("/messages")
def admin_list_messages(admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    rows = db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).all()
    return [
        {
            "id": m.id,
            "name": m.name,
            "email": m.email,
            "subject": m.subject,
            "message": m.message,
            "status": m.status,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in rows
    ]
