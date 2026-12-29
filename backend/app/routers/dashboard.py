from collections import Counter
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ChatHistory, CropRecommendation, PlantAnalysis, SavedReport, User
from app.security import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["Farmer Dashboard"])


@router.get("/summary")
def dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    analyses = (
        db.query(PlantAnalysis)
        .filter(PlantAnalysis.user_id == current_user.id)
        .order_by(PlantAnalysis.created_at.desc())
        .all()
    )
    saved_reports = (
        db.query(SavedReport)
        .filter(SavedReport.user_id == current_user.id)
        .order_by(SavedReport.created_at.desc())
        .limit(10)
        .all()
    )
    crop_recs = (
        db.query(CropRecommendation)
        .filter(CropRecommendation.user_id == current_user.id)
        .order_by(CropRecommendation.created_at.desc())
        .limit(6)
        .all()
    )
    chat_rows = (
        db.query(ChatHistory)
        .filter(ChatHistory.user_id == current_user.id, ChatHistory.role == "user")
        .order_by(ChatHistory.created_at.desc())
        .limit(8)
        .all()
    )

    total = len(analyses)
    healthy = sum(1 for a in analyses if "healthy" in (a.health_status or "").lower())
    diseased = sum(1 for a in analyses if "unhealthy" in (a.health_status or "").lower())
    pending_or_uncertain = total - healthy - diseased

    status_dist = [
        {"name": "Healthy", "value": healthy},
        {"name": "Potential Disease", "value": diseased},
        {"name": "Pending / Uncertain", "value": pending_or_uncertain},
    ]

    crop_counts = Counter(a.predicted_crop or "Unclassified" for a in analyses)
    crop_breakdown = [{"crop": k, "count": v} for k, v in crop_counts.most_common(6)]

    # Activity trend by date
    date_counts = Counter(a.created_at.strftime("%Y-%m-%d") for a in analyses if a.created_at)
    trend = [{"date": d, "analyses": c} for d, c in sorted(date_counts.items())[-14:]]

    return {
        "metrics": {
            "total_analyses": total,
            "healthy_plants": healthy,
            "potential_diseases": diseased,
            "saved_reports_count": len(saved_reports),
            "crop_recommendations_count": len(crop_recs),
        },
        "health_distribution": status_dist,
        "crop_breakdown": crop_breakdown,
        "analysis_trend": trend,
        "recent_analyses": [
            {
                "id": a.id,
                "image_url": a.image_data or f"/uploads/{a.image_filename}",
                "predicted_crop": a.predicted_crop or "Awaiting model",
                "predicted_disease": a.predicted_disease or a.health_status,
                "health_status": a.health_status,
                "confidence_score": a.confidence_score,
                "model_status": a.model_status,
                "created_at": a.created_at.isoformat() if a.created_at else None,
            }
            for a in analyses[:6]
        ],
        "saved_reports": [
            {
                "id": r.id,
                "analysis_id": r.analysis_id,
                "title": r.title,
                "farmer_notes": r.farmer_notes,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in saved_reports
        ],
        "recent_crop_recommendations": [
            {
                "id": cr.id,
                "location": cr.location or "Not specified",
                "season": cr.season,
                "model_used": cr.model_used,
                "top_crop": (cr.recommended_crops[0]["crop"] if cr.recommended_crops else "—"),
                "top_score": (cr.recommended_crops[0]["suitability_score"] if cr.recommended_crops else None),
                "created_at": cr.created_at.isoformat() if cr.created_at else None,
            }
            for cr in crop_recs
        ],
        "recent_conversations": [
            {
                "session_id": c.session_id,
                "snippet": c.content[:100],
                "created_at": c.created_at.isoformat() if c.created_at else None,
            }
            for c in chat_rows
        ],
    }
