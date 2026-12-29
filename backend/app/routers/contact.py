from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import check_db_connection, get_db
from app.models import ContactMessage
from app.schemas import ContactCreate
from app.services.ai_vision import vision_service
from app.services.crop_ml import crop_ml_service
from app.services.gemini_service import get_assistant_status

router = APIRouter(tags=["System & Contact"])


@router.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "AgriWise AI Backend",
        "database": check_db_connection(),
        "vision_model": vision_service.get_status(),
        "crop_model": crop_ml_service.get_status(),
        "assistant": get_assistant_status(),
    }


@router.post("/api/contact", status_code=status.HTTP_201_CREATED)
def submit_contact(payload: ContactCreate, db: Session = Depends(get_db)):
    msg = ContactMessage(
        name=payload.name.strip(),
        email=payload.email.lower().strip(),
        subject=payload.subject.strip(),
        message=payload.message.strip(),
        status="new",
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return {
        "id": msg.id,
        "message": "Thank you for contacting AgriWise AI. Your message has been recorded.",
    }
