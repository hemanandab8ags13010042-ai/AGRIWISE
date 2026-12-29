import uuid
from datetime import date, timedelta
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ai_models.preprocess import ALLOWED_EXTENSIONS, validate_and_load_image
from app.agents.coordinator import run_multi_agent_coordinator
from app.config import get_settings
from app.database import get_db
from app.models import (
    AerialAnalysis,
    AgentRun,
    Crop,
    CropCalendarTask,
    CropRecommendation,
    FarmExpense,
    FarmField,
    FieldLog,
    PlantAnalysis,
    User,
    YieldPrediction,
)
from app.security import get_current_user
from app.services.aerial_service import analyze_aerial_image
from app.services.disease_risk_service import compute_disease_risk
from app.services.knowledge_graph_service import build_knowledge_graph
from app.services.weather_service import fetch_weather_summary
from app.services.yield_service import yield_service
from app.utils_images import image_to_data_url

router = APIRouter(prefix="/api/ecosystem", tags=["Advanced Ecosystem"])
settings = get_settings()


# -------------------- Pydantic Input Schemas --------------------
class YieldInput(BaseModel):
    crop_name: str = "Maize"
    location: Optional[str] = None
    area_acres: float = Field(1.0, gt=0, le=100000)
    temperature_c: float = Field(26.0, ge=-5, le=55)
    rainfall_mm: float = Field(750.0, ge=0, le=5000)
    humidity_percent: float = Field(65.0, ge=5, le=100)
    soil_ph: float = Field(6.5, ge=3.5, le=9.5)
    nitrogen: float = Field(70.0, ge=0, le=300)
    phosphorus: float = Field(45.0, ge=0, le=300)
    potassium: float = Field(55.0, ge=0, le=400)
    irrigation_level: str = "Moderate"


class SimulateInput(BaseModel):
    baseline: YieldInput
    scenarios: List[Dict[str, Any]]


class MultiAgentInput(BaseModel):
    goal: str = Field(..., min_length=3, max_length=800)
    crop_name: str = "Tomato"
    location: Optional[str] = None
    soil_type: str = "Loamy"
    soil_ph: float = 6.5
    nitrogen: float = 60.0
    phosphorus: float = 45.0
    potassium: float = 55.0
    temperature_c: float = 27.0
    humidity_percent: float = 68.0
    rainfall_mm: float = 5.0
    annual_rainfall_mm: float = 750.0
    growth_stage: str = "Vegetative"
    irrigation_level: str = "Moderate"
    irrigation_method: str = "Drip"
    area_acres: float = 2.0
    prefer_organic: bool = False
    force_agents: Optional[List[str]] = None


class DiseaseRiskInput(BaseModel):
    crop_name: str = "Tomato"
    location: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    temperature_c: float = 26.0
    humidity_percent: float = 72.0
    rainfall_mm: float = 5.0
    field_observations: str = ""
    use_live_weather: bool = False


class FieldCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    crop_name: str = "Tomato"
    area_acres: float = Field(1.0, gt=0)
    soil_type: str = "Loamy"
    soil_ph: float = 6.5
    location: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    planting_date: Optional[str] = None
    growth_stage: str = "Seedling"
    irrigation_method: str = "Drip"
    health_score: float = Field(84.0, ge=0, le=100)
    notes: Optional[str] = None


class FieldLogCreate(BaseModel):
    log_type: str = "observation"
    title: str = Field(..., min_length=2, max_length=160)
    details: Optional[str] = None
    event_date: Optional[str] = None


class CalendarTaskCreate(BaseModel):
    field_id: Optional[int] = None
    crop_name: str
    title: str = Field(..., min_length=2, max_length=160)
    category: str = "general"
    due_date: str
    priority: str = "Medium"
    notes: Optional[str] = None


class CalendarGenerateInput(BaseModel):
    crop_name: str
    planting_date: str
    field_id: Optional[int] = None


class ExpenseCreate(BaseModel):
    field_id: Optional[int] = None
    crop_name: str
    entry_type: str = "expense"
    category: str = "Input"
    description: str = Field(..., min_length=2, max_length=220)
    amount: float = Field(..., ge=0)
    currency: str = "INR"
    entry_date: Optional[str] = None


class ProfitEstimateInput(BaseModel):
    crop_name: str = "Maize"
    area_acres: float = Field(2.0, gt=0)
    seed_cost: float = 3500
    fertilizer_cost: float = 5500
    pesticide_cost: float = 3000
    labor_cost: float = 9000
    irrigation_cost: float = 2500
    machinery_misc_cost: float = 4000
    expected_yield_t_ha: Optional[float] = None
    market_price_per_tonne: float = 22000


# -------------------- ML Metrics & Yield & Simulator --------------------
@router.get("/ml/metrics")
def ml_metrics(_current_user: User = Depends(get_current_user)):
    return {"yield_model": yield_service.get_metrics()}


@router.post("/yield/predict")
def predict_yield(
    payload: YieldInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        res = yield_service.predict(payload.model_dump())
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    row = YieldPrediction(
        user_id=current_user.id,
        crop_name=res["crop_name"],
        location=payload.location,
        area_acres=payload.area_acres,
        input_payload=payload.model_dump(),
        predicted_yield_t_ha=res["predicted_yield_t_ha"],
        lower_bound_t_ha=res["lower_bound_t_ha"],
        upper_bound_t_ha=res["upper_bound_t_ha"],
        total_estimated_tonnes=res["total_estimated_tonnes"],
        model_used=res["model_used"],
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, **res}


@router.get("/yield/history")
def yield_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(YieldPrediction)
        .filter(YieldPrediction.user_id == current_user.id)
        .order_by(YieldPrediction.created_at.desc())
        .limit(25)
        .all()
    )
    return [
        {
            "id": r.id,
            "crop_name": r.crop_name,
            "location": r.location,
            "area_acres": r.area_acres,
            "predicted_yield_t_ha": r.predicted_yield_t_ha,
            "lower_bound_t_ha": r.lower_bound_t_ha,
            "upper_bound_t_ha": r.upper_bound_t_ha,
            "total_estimated_tonnes": r.total_estimated_tonnes,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/simulator/compare")
def simulate_scenarios(payload: SimulateInput, _current_user: User = Depends(get_current_user)):
    try:
        return yield_service.simulate(payload.baseline.model_dump(), payload.scenarios)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))


# -------------------- Multi-Agent Intelligence --------------------
@router.post("/multi-agent/run")
def run_agents(
    payload: MultiAgentInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    res = run_multi_agent_coordinator(db, payload.model_dump())
    row = AgentRun(
        user_id=current_user.id,
        goal=res["goal"],
        selected_agents=res["selected_agents"],
        conflicts_resolved=res["conflicts_resolved"],
        agent_outputs=res["agent_outputs"],
        combined_plan=res["combined_plan"],
        total_latency_ms=res["total_latency_ms"],
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, **res}


@router.get("/multi-agent/runs")
def list_agent_runs(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(AgentRun)
        .filter(AgentRun.user_id == current_user.id)
        .order_by(AgentRun.created_at.desc())
        .limit(15)
        .all()
    )
    return [
        {
            "id": r.id,
            "goal": r.goal,
            "selected_agents": r.selected_agents,
            "conflicts_resolved": r.conflicts_resolved or [],
            "total_latency_ms": r.total_latency_ms,
            "summary": (r.combined_plan or {}).get("executive_summary", ""),
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


# -------------------- Weather & Disease Risk --------------------
@router.get("/weather")
def get_weather(
    location: Optional[str] = None,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
    _current_user: User = Depends(get_current_user),
):
    return fetch_weather_summary(location=location, latitude=lat, longitude=lon)


@router.post("/disease-risk")
def disease_risk(payload: DiseaseRiskInput, _current_user: User = Depends(get_current_user)):
    return compute_disease_risk(payload.model_dump())


# -------------------- Knowledge Graph --------------------
@router.get("/knowledge-graph")
def knowledge_graph(
    crop: Optional[str] = None,
    category: Optional[str] = None,
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return build_knowledge_graph(db, focus_crop=crop, category=category)


# -------------------- Satellite & Drone Aerial Analysis --------------------
@router.post("/aerial/analyze")
async def analyze_aerial(
    file: UploadFile = File(...),
    field_id: Optional[int] = Form(None),
    source_type: str = Form("drone_rgb"),
    notes: Optional[str] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from pathlib import Path
    ext = Path(file.filename or "field.jpg").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Upload JPG, PNG, or WEBP imagery.")
    raw = await file.read()
    try:
        pil_img, _meta = validate_and_load_image(raw, max_mb=settings.max_upload_mb)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    upload_dir = settings.resolved_upload_dir
    upload_dir.mkdir(parents=True, exist_ok=True)
    fname = f"aerial_{uuid.uuid4().hex}.jpg"
    pil_img.save(upload_dir / fname, format="JPEG", quality=90)

    aerial_data_url = image_to_data_url(pil_img)
    res = analyze_aerial_image(pil_img, source_type=source_type)
    rec = AerialAnalysis(
        user_id=current_user.id,
        field_id=field_id,
        source_type=source_type,
        image_filename=fname,
        image_data=aerial_data_url,
        indices_json=res["indices"],
        canopy_pct=res["canopy_pct"],
        stressed_pct=res["stressed_pct"],
        bare_soil_pct=res["bare_soil_pct"],
        health_score=res["health_score"],
        heatmap_b64=res["heatmap_data_url"],
        notes=notes,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return {"id": rec.id, "image_url": aerial_data_url, **res}


@router.get("/aerial/history")
def aerial_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(AerialAnalysis)
        .filter(AerialAnalysis.user_id == current_user.id)
        .order_by(AerialAnalysis.created_at.desc())
        .limit(12)
        .all()
    )
    return [
        {
            "id": r.id,
            "source_type": r.source_type,
            "image_url": r.image_data or f"/uploads/{r.image_filename}",
            "canopy_pct": r.canopy_pct,
            "stressed_pct": r.stressed_pct,
            "bare_soil_pct": r.bare_soil_pct,
            "health_score": r.health_score,
            "indices": r.indices_json,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


# -------------------- Farm Digital Twin --------------------
@router.get("/fields")
def list_fields(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(FarmField)
        .filter(FarmField.user_id == current_user.id)
        .order_by(FarmField.created_at.desc())
        .all()
    )
    out = []
    for f in rows:
        logs = db.query(FieldLog).filter(FieldLog.field_id == f.id).order_by(FieldLog.created_at.desc()).limit(5).all()
        out.append({
            "id": f.id,
            "name": f.name,
            "crop_name": f.crop_name,
            "area_acres": f.area_acres,
            "soil_type": f.soil_type,
            "soil_ph": f.soil_ph,
            "location": f.location,
            "latitude": f.latitude,
            "longitude": f.longitude,
            "planting_date": f.planting_date,
            "growth_stage": f.growth_stage,
            "irrigation_method": f.irrigation_method,
            "health_score": f.health_score,
            "status": f.status,
            "notes": f.notes,
            "logs": [{"id": l.id, "log_type": l.log_type, "title": l.title, "details": l.details, "event_date": l.event_date} for l in logs],
        })
    return out


@router.post("/fields", status_code=status.HTTP_201_CREATED)
def create_field(payload: FieldCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    f = FarmField(user_id=current_user.id, **payload.model_dump())
    db.add(f)
    db.commit()
    db.refresh(f)
    return {"id": f.id, **payload.model_dump()}


@router.delete("/fields/{field_id}")
def delete_field(field_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    f = db.query(FarmField).filter(FarmField.id == field_id).first()
    if not f:
        raise HTTPException(status_code=404, detail="Field not found.")
    if f.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You do not have permission to delete this field.")
    db.delete(f)
    db.commit()
    return {"message": "Field removed."}


@router.post("/fields/{field_id}/logs", status_code=status.HTTP_201_CREATED)
def add_field_log(
    field_id: int,
    payload: FieldLogCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    f = db.query(FarmField).filter(FarmField.id == field_id).first()
    if not f:
        raise HTTPException(status_code=404, detail="Field not found.")
    if f.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You do not have access to this field.")
    log = FieldLog(
        field_id=field_id,
        user_id=current_user.id,
        log_type=payload.log_type,
        title=payload.title,
        details=payload.details,
        event_date=payload.event_date or date.today().isoformat(),
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return {"id": log.id, "message": "Field log recorded."}


# -------------------- Smart Crop Calendar --------------------
@router.get("/calendar")
def list_calendar_tasks(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(CropCalendarTask)
        .filter(CropCalendarTask.user_id == current_user.id)
        .order_by(CropCalendarTask.due_date.asc())
        .all()
    )
    return [
        {
            "id": r.id,
            "field_id": r.field_id,
            "crop_name": r.crop_name,
            "title": r.title,
            "category": r.category,
            "due_date": r.due_date,
            "priority": r.priority,
            "notes": r.notes,
            "completed": r.completed,
        }
        for r in rows
    ]


@router.post("/calendar", status_code=status.HTTP_201_CREATED)
def create_calendar_task(payload: CalendarTaskCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    t = CropCalendarTask(user_id=current_user.id, **payload.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return {"id": t.id, **payload.model_dump(), "completed": False}


@router.patch("/calendar/{task_id}/toggle")
def toggle_calendar_task(task_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    t = db.query(CropCalendarTask).filter(CropCalendarTask.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Task not found.")
    if t.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You do not have permission to update this task.")
    t.completed = not t.completed
    db.commit()
    return {"id": t.id, "completed": t.completed}


@router.delete("/calendar/{task_id}")
def delete_calendar_task(task_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    t = db.query(CropCalendarTask).filter(CropCalendarTask.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Task not found.")
    if t.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You do not have permission to delete this task.")
    db.delete(t)
    db.commit()
    return {"message": "Task deleted."}


@router.post("/calendar/generate")
def generate_crop_calendar(
    payload: CalendarGenerateInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    crop = db.query(Crop).filter(Crop.name.ilike(payload.crop_name.strip())).first()
    duration = int(crop.growth_duration_days or 105) if crop else 105
    try:
        start = date.fromisoformat(payload.planting_date)
    except ValueError:
        raise HTTPException(status_code=400, detail="Use YYYY-MM-DD planting date.")

    milestones = [
        (0, "sowing", f"Land prep & sow {payload.crop_name}", "High", "Incorporate compost/basal fertilizer; ensure uniform seed depth."),
        (max(7, int(duration * 0.08)), "irrigation", f"Establishment irrigation ({payload.crop_name})", "High", "Check germination uniformity and keep topsoil moist."),
        (max(18, int(duration * 0.22)), "fertilizer", "First nutrient top-dressing & weed check", "Medium", "Confirm soil moisture before applying N/organic compost."),
        (max(28, int(duration * 0.35)), "scouting", "Early pest & foliar disease scouting", "High", "Inspect leaf undersides; capture close-ups in AI Crop Doctor if spots appear."),
        (max(45, int(duration * 0.52)), "irrigation", "Flowering / critical moisture check", "High", "Most yield-sensitive stage — avoid drought stress."),
        (max(60, int(duration * 0.65)), "fertilizer", "Potassium / micronutrient support check", "Medium", "Supports fruit set, tuber bulking, or grain fill."),
        (max(75, int(duration * 0.80)), "scouting", "Pre-harvest disease & pest sweep", "Medium", "Observe product pre-harvest intervals (PHI) if spraying."),
        (duration, "harvest", f"Target harvest window ({payload.crop_name})", "High", "Harvest at optimal physiological maturity and store dry."),
    ]

    created = []
    for offset, cat, title, prio, notes in milestones:
        due = (start + timedelta(days=offset)).isoformat()
        t = CropCalendarTask(
            user_id=current_user.id,
            field_id=payload.field_id,
            crop_name=crop.name if crop else payload.crop_name,
            title=title,
            category=cat,
            due_date=due,
            priority=prio,
            notes=notes,
        )
        db.add(t)
        db.flush()
        created.append({"id": t.id, "title": title, "category": cat, "due_date": due, "priority": prio, "completed": False})
    db.commit()
    return {"crop_name": crop.name if crop else payload.crop_name, "duration_days": duration, "tasks": created}


# -------------------- Financial Planning --------------------
@router.get("/finance")
def list_expenses(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(FarmExpense)
        .filter(FarmExpense.user_id == current_user.id)
        .order_by(FarmExpense.created_at.desc())
        .all()
    )
    total_exp = sum(r.amount for r in rows if r.entry_type == "expense")
    total_rev = sum(r.amount for r in rows if r.entry_type == "revenue")
    return {
        "entries": [
            {
                "id": r.id,
                "crop_name": r.crop_name,
                "entry_type": r.entry_type,
                "category": r.category,
                "description": r.description,
                "amount": r.amount,
                "currency": r.currency,
                "entry_date": r.entry_date,
            }
            for r in rows
        ],
        "summary": {"total_expenses": round(total_exp, 2), "total_revenue": round(total_rev, 2), "net_profit": round(total_rev - total_exp, 2)},
    }


@router.post("/finance", status_code=status.HTTP_201_CREATED)
def add_expense(payload: ExpenseCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    e = FarmExpense(
        user_id=current_user.id,
        field_id=payload.field_id,
        crop_name=payload.crop_name,
        entry_type=payload.entry_type,
        category=payload.category,
        description=payload.description,
        amount=payload.amount,
        currency=payload.currency,
        entry_date=payload.entry_date or date.today().isoformat(),
    )
    db.add(e)
    db.commit()
    db.refresh(e)
    return {"id": e.id, "message": "Financial entry saved."}


@router.delete("/finance/{entry_id}")
def delete_expense(entry_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    e = db.query(FarmExpense).filter(FarmExpense.id == entry_id).first()
    if not e:
        raise HTTPException(status_code=404, detail="Entry not found.")
    if e.user_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="You do not have permission to delete this entry.")
    db.delete(e)
    db.commit()
    return {"message": "Entry deleted."}


@router.post("/finance/estimate")
def estimate_profitability(payload: ProfitEstimateInput, _current_user: User = Depends(get_current_user)):
    total_cost = round(
        payload.seed_cost + payload.fertilizer_cost + payload.pesticide_cost
        + payload.labor_cost + payload.irrigation_cost + payload.machinery_misc_cost,
        2,
    )
    est_yield_t_ha = payload.expected_yield_t_ha
    if est_yield_t_ha is None:
        try:
            est_yield_t_ha = yield_service.predict({"crop_name": payload.crop_name, "area_acres": payload.area_acres})["predicted_yield_t_ha"]
        except Exception:
            est_yield_t_ha = 4.0

    total_tonnes = round(est_yield_t_ha * (payload.area_acres * 0.404686), 2)
    revenue = round(total_tonnes * payload.market_price_per_tonne, 2)
    net = round(revenue - total_cost, 2)
    roi = round((net / max(total_cost, 1)) * 100, 1)
    breakeven_price = round(total_cost / max(total_tonnes, 0.01), 2)

    return {
        "crop_name": payload.crop_name,
        "area_acres": payload.area_acres,
        "estimated_yield_t_ha": est_yield_t_ha,
        "total_tonnes": total_tonnes,
        "total_cost": total_cost,
        "expected_revenue": revenue,
        "net_profit": net,
        "roi_percent": roi,
        "breakeven_price_per_tonne": breakeven_price,
        "cost_breakdown": [
            {"category": "Seeds", "amount": payload.seed_cost},
            {"category": "Fertilizers", "amount": payload.fertilizer_cost},
            {"category": "Pesticides", "amount": payload.pesticide_cost},
            {"category": "Labor", "amount": payload.labor_cost},
            {"category": "Irrigation", "amount": payload.irrigation_cost},
            {"category": "Machinery & Misc", "amount": payload.machinery_misc_cost},
        ],
    }


# -------------------- Advanced Analytics Overview --------------------
@router.get("/analytics/overview")
def analytics_overview(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    analyses = db.query(PlantAnalysis).filter(PlantAnalysis.user_id == current_user.id).all()
    fields = db.query(FarmField).filter(FarmField.user_id == current_user.id).all()
    expenses = db.query(FarmExpense).filter(FarmExpense.user_id == current_user.id).all()
    yields = (
        db.query(YieldPrediction)
        .filter(YieldPrediction.user_id == current_user.id)
        .order_by(YieldPrediction.created_at.desc())
        .limit(10)
        .all()
    )
    tasks = db.query(CropCalendarTask).filter(CropCalendarTask.user_id == current_user.id).all()
    agent_runs = db.query(AgentRun).filter(AgentRun.user_id == current_user.id).count()
    aerial_count = db.query(AerialAnalysis).filter(AerialAnalysis.user_id == current_user.id).count()

    healthy = sum(1 for a in analyses if "healthy" in (a.health_status or "").lower())
    unhealthy = sum(1 for a in analyses if "unhealthy" in (a.health_status or "").lower())
    other = max(0, len(analyses) - healthy - unhealthy)

    exp_total = sum(e.amount for e in expenses if e.entry_type == "expense")
    rev_total = sum(e.amount for e in expenses if e.entry_type == "revenue")
    avg_health = round(sum(f.health_score for f in fields) / max(len(fields), 1), 1) if fields else 0.0

    risk_snap = compute_disease_risk({"crop_name": fields[0].crop_name if fields else "Tomato", "temperature_c": 27, "humidity_percent": 72, "rainfall_mm": 4})

    return {
        "kpis": {
            "total_analyses": len(analyses),
            "digital_twin_fields": len(fields),
            "avg_field_health": avg_health,
            "upcoming_tasks": sum(1 for t in tasks if not t.completed),
            "multi_agent_runs": agent_runs,
            "aerial_scans": aerial_count,
            "total_expenses": round(exp_total, 2),
            "total_revenue": round(rev_total, 2),
            "net_profit": round(rev_total - exp_total, 2),
            "latest_predicted_yield": yields[0].predicted_yield_t_ha if yields else None,
        },
        "health_distribution": [
            {"name": "Healthy", "value": healthy},
            {"name": "Potential Issue", "value": unhealthy},
            {"name": "Uncertain / Other", "value": other},
        ],
        "yield_history": [
            {"crop": y.crop_name, "yield_t_ha": y.predicted_yield_t_ha, "low": y.lower_bound_t_ha, "high": y.upper_bound_t_ha}
            for y in yields[:6]
        ],
        "weather_risk": risk_snap,
        "ml_metrics": yield_service.get_metrics(),
    }
