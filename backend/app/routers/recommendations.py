from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import CropRecommendation, Recommendation, User
from app.schemas import CropRecommendationInput, FertilizerInput, IrrigationInput
from app.security import get_current_user
from app.services.crop_ml import crop_ml_service
from app.services.fertilizer_engine import analyze_fertilizer
from app.services.irrigation_engine import generate_irrigation_plan

router = APIRouter(prefix="/api/recommendations", tags=["Smart Recommendations"])


@router.get("/crop-model-status")
def crop_model_status():
    return crop_ml_service.get_status()


@router.post("/crops")
def recommend_crops(
    payload: CropRecommendationInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data = payload.model_dump()
    result = crop_ml_service.recommend(data)

    row = CropRecommendation(
        user_id=current_user.id,
        location=data.get("location"),
        soil_type=data.get("soil_type"),
        soil_ph=data["soil_ph"],
        nitrogen=data["nitrogen"],
        phosphorus=data["phosphorus"],
        potassium=data["potassium"],
        temperature=data["temperature"],
        humidity=data["humidity"],
        rainfall=data["rainfall"],
        irrigation_availability=data.get("irrigation_availability"),
        season=data.get("season"),
        model_used=result["model_used"],
        recommended_crops=result["recommended_crops"],
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, **result}


@router.post("/fertilizer")
def recommend_fertilizer(
    payload: FertilizerInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data = payload.model_dump()
    result = analyze_fertilizer(data)

    row = Recommendation(
        user_id=current_user.id,
        module_type="fertilizer",
        crop_name=data["crop_name"],
        input_payload=data,
        result_payload=result,
        summary="; ".join(result["possible_deficiencies"][:2]),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, **result}


@router.post("/irrigation")
def recommend_irrigation(
    payload: IrrigationInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    data = payload.model_dump()
    result = generate_irrigation_plan(data)

    row = Recommendation(
        user_id=current_user.id,
        module_type="irrigation",
        crop_name=data["crop_name"],
        input_payload=data,
        result_payload=result,
        summary=result["summary"],
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, **result}
