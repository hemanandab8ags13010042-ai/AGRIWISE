import uuid
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ai_models.preprocess import validate_and_load_image
from app.config import get_settings
from app.database import get_db
from app.models import ChatHistory, PlantAnalysis, User
from app.security import get_current_user
from app.services.ai_vision import vision_service
from app.services.gemini_service import generate_assistant_reply, get_assistant_status
from app.utils_images import image_to_data_url

router = APIRouter(prefix="/api/assistant", tags=["AgriWise AI Assistant"])
settings = get_settings()


@router.get("/status")
def assistant_status():
    return get_assistant_status()


@router.post("/chat")
async def chat_with_assistant(
    message: str = Form(...),
    session_id: Optional[str] = Form(None),
    analysis_id: Optional[int] = Form(None),
    language: str = Form("en"),
    image: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    clean_msg = message.strip()
    if not clean_msg:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    sid = (session_id or f"sess-{uuid.uuid4().hex[:12]}").strip()

    # Load prior history for session (strictly scoped to authenticated user)
    prior_rows = (
        db.query(ChatHistory)
        .filter(ChatHistory.session_id == sid, ChatHistory.user_id == current_user.id)
        .order_by(ChatHistory.created_at.asc())
        .limit(16)
        .all()
    )
    history = [{"role": r.role, "content": r.content} for r in prior_rows]

    # Optional linked analysis context
    analysis_context = None
    linked_analysis_id = analysis_id
    if analysis_id is not None:
        a = db.query(PlantAnalysis).filter(PlantAnalysis.id == analysis_id).first()
        if a and (a.user_id == current_user.id or current_user.role == "admin"):
            analysis_context = {
                "model_status": a.model_status,
                "predicted_crop": a.predicted_crop,
                "predicted_disease": a.predicted_disease,
                "confidence_score": a.confidence_score,
                "is_uncertain": a.is_uncertain,
                "image_diagnostics": a.image_diagnostics or {},
            }

    image_bytes = None
    image_mime = None
    saved_filename = None
    saved_image_data = None
    if image is not None and image.filename:
        raw = await image.read()
        try:
            pil_img, meta = validate_and_load_image(raw, max_mb=settings.max_upload_mb)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))

        upload_dir = settings.resolved_upload_dir
        upload_dir.mkdir(parents=True, exist_ok=True)
        saved_filename = f"chat_{uuid.uuid4().hex}.jpg"
        pil_img.save(upload_dir / saved_filename, format="JPEG", quality=90)
        saved_image_data = image_to_data_url(pil_img)
        image_bytes = raw
        image_mime = f"image/{meta['format'].lower()}" if meta["format"] != "JPG" else "image/jpeg"

        # Ground chatbot with actual vision pipeline output
        analysis_context = vision_service.analyze(pil_img, db)

    # Persist user message
    user_entry = ChatHistory(
        user_id=current_user.id,
        session_id=sid,
        role="user",
        content=clean_msg,
        image_filename=saved_filename,
        image_data=saved_image_data,
        analysis_id=linked_analysis_id,
        provider_status="user",
    )
    db.add(user_entry)
    db.flush()

    reply_payload = await generate_assistant_reply(
        db=db,
        user_message=clean_msg,
        history=history,
        image_bytes=image_bytes,
        image_mime=image_mime,
        analysis_context=analysis_context,
        language=language,
    )

    ai_entry = ChatHistory(
        user_id=current_user.id,
        session_id=sid,
        role="assistant",
        content=reply_payload["reply"],
        analysis_id=linked_analysis_id,
        provider_status=reply_payload["provider_status"],
        sources_json=reply_payload.get("sources", []),
    )
    db.add(ai_entry)
    db.commit()

    return {
        "session_id": sid,
        "reply": reply_payload["reply"],
        "provider_status": reply_payload["provider_status"],
        "sources": reply_payload.get("sources", []),
        "image_url": saved_image_data or (f"/uploads/{saved_filename}" if saved_filename else None),
        "analysis_context": analysis_context,
        "created_at": ai_entry.created_at.isoformat() if ai_entry.created_at else None,
    }


@router.get("/sessions")
def list_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ChatHistory)
        .filter(ChatHistory.user_id == current_user.id)
        .order_by(ChatHistory.created_at.desc())
        .limit(200)
        .all()
    )
    sessions = {}
    for r in rows:
        if r.session_id not in sessions:
            sessions[r.session_id] = {
                "session_id": r.session_id,
                "last_message": r.content[:110],
                "updated_at": r.created_at.isoformat() if r.created_at else None,
                "message_count": 0,
            }
        sessions[r.session_id]["message_count"] += 1
    return list(sessions.values())


@router.get("/history/{session_id}")
def get_session_history(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ChatHistory)
        .filter(ChatHistory.session_id == session_id, ChatHistory.user_id == current_user.id)
        .order_by(ChatHistory.created_at.asc())
        .all()
    )
    return [
        {
            "id": r.id,
            "role": r.role,
            "content": r.content,
            "image_url": r.image_data or (f"/uploads/{r.image_filename}" if r.image_filename else None),
            "provider_status": r.provider_status,
            "sources": r.sources_json or [],
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
