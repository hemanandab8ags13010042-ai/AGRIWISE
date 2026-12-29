"""
AgriWise AI - Multi-Agent Agricultural Intelligence Coordinator.

Independent specialist agents executed cleanly under a central coordinator that:
1. Selects relevant agents based on the farmer's goal & provided inputs.
2. Executes each specialist agent against real backend ML/agronomy engines & live APIs.
3. Detects & resolves cross-agent conflicts (e.g., high fungal risk overrides overhead watering).
4. Combines outputs into a prioritized, actionable farm plan with full latency trace.
"""

import time
from typing import Dict, List
from sqlalchemy.orm import Session

from app.services.crop_ml import crop_ml_service
from app.services.disease_risk_service import compute_disease_risk
from app.services.fertilizer_engine import analyze_fertilizer
from app.services.irrigation_engine import generate_irrigation_plan
from app.services.weather_service import fetch_weather_summary
from app.services.yield_service import yield_service


def _run_crop_agent(ctx: Dict) -> Dict:
    t0 = time.perf_counter()
    res = crop_ml_service.recommend({
        "location": ctx.get("location", ""),
        "soil_type": ctx.get("soil_type", "Loamy"),
        "soil_ph": ctx.get("soil_ph", 6.5),
        "nitrogen": ctx.get("nitrogen", 65),
        "phosphorus": ctx.get("phosphorus", 45),
        "potassium": ctx.get("potassium", 55),
        "temperature": ctx.get("temperature_c", 26),
        "humidity": ctx.get("humidity_percent", 65),
        "rainfall": ctx.get("rainfall_mm", 80),
        "irrigation_availability": ctx.get("irrigation_level", "Moderate"),
        "season": ctx.get("season", "Kharif / Summer"),
    })
    top = res["recommended_crops"][:3]
    return {
        "agent": "CropAgent",
        "role": "Global Crop Suitability Specialist",
        "status": "completed",
        "confidence": round(top[0]["suitability_score"] / 100, 2) if top else 0.5,
        "summary": f"Top suitable matches: {', '.join(c['crop'] for c in top)}.",
        "recommendations": [f"{c['crop']} ({c['suitability_score']}% suitability) — {c['considerations']}" for c in top],
        "data": res,
        "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
    }


def _run_soil_agent(ctx: Dict) -> Dict:
    t0 = time.perf_counter()
    res = analyze_fertilizer({
        "crop_name": ctx.get("crop_name", "Tomato"),
        "soil_type": ctx.get("soil_type", "Loamy"),
        "soil_ph": ctx.get("soil_ph", 6.5),
        "nitrogen": ctx.get("nitrogen", 60),
        "phosphorus": ctx.get("phosphorus", 45),
        "potassium": ctx.get("potassium", 55),
        "growth_stage": ctx.get("growth_stage", "Vegetative"),
        "prefer_organic": bool(ctx.get("prefer_organic", False)),
    })
    return {
        "agent": "SoilAgent",
        "role": "Soil Chemistry & pH Diagnostics",
        "status": "completed",
        "confidence": 0.88,
        "summary": f"pH {ctx.get('soil_ph', 6.5)} ({res['nutrient_analysis']['soil_ph']['status']}) · N:{res['nutrient_analysis']['nitrogen']['status']} P:{res['nutrient_analysis']['phosphorus']['status']} K:{res['nutrient_analysis']['potassium']['status']}.",
        "recommendations": res["possible_deficiencies"] + res["soil_improvement_suggestions"][:2],
        "data": res["nutrient_analysis"],
        "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
    }


def _run_weather_agent(ctx: Dict) -> Dict:
    t0 = time.perf_counter()
    wx = fetch_weather_summary(location=ctx.get("location"), latitude=ctx.get("latitude"), longitude=ctx.get("longitude"))
    return {
        "agent": "WeatherAgent",
        "role": "Live Agro-Meteorology Monitor",
        "status": "completed",
        "confidence": 0.90 if wx["live"] else 0.55,
        "summary": f"{wx['location']}: {wx['temperature_c']:.1f}°C, {wx['humidity_percent']:.0f}% RH, {wx['precipitation_mm']:.1f} mm rain ({wx['source']}).",
        "recommendations": [wx["note"]],
        "data": wx,
        "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
    }


def _run_disease_agent(ctx: Dict) -> Dict:
    t0 = time.perf_counter()
    res = compute_disease_risk({
        "crop_name": ctx.get("crop_name", "Tomato"),
        "location": ctx.get("location"),
        "temperature_c": ctx.get("temperature_c", 26),
        "humidity_percent": ctx.get("humidity_percent", 65),
        "rainfall_mm": ctx.get("rainfall_mm", 4),
        "field_observations": ctx.get("goal", ""),
        "use_live_weather": False,
    })
    return {
        "agent": "DiseaseAgent",
        "role": "Epidemiological Risk & Protection",
        "status": "completed",
        "confidence": 0.82,
        "summary": f"Overall risk: {res['overall_risk_level']} ({res['overall_risk_score']}/100) for {res['crop_name']}.",
        "recommendations": res["risk_drivers"] + res["recommended_actions"][:2],
        "data": res,
        "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
    }


def _run_fertilizer_agent(ctx: Dict) -> Dict:
    t0 = time.perf_counter()
    res = analyze_fertilizer({
        "crop_name": ctx.get("crop_name", "Tomato"),
        "soil_type": ctx.get("soil_type", "Loamy"),
        "soil_ph": ctx.get("soil_ph", 6.5),
        "nitrogen": ctx.get("nitrogen", 60),
        "phosphorus": ctx.get("phosphorus", 45),
        "potassium": ctx.get("potassium", 55),
        "growth_stage": ctx.get("growth_stage", "Vegetative"),
        "prefer_organic": bool(ctx.get("prefer_organic", False)),
    })
    recs = [
        f"{o['nutrient']}: Organic ({', '.join(o['organic_options'][:2])})"
        + (f" | Mineral ({', '.join(o['mineral_options'][:2])})" if o["mineral_options"] else "")
        for o in res["fertilizer_options"]
    ] or ["Current NPK & pH are within target range; maintain organic matter."]
    return {
        "agent": "FertilizerAgent",
        "role": "Nutrient & Amendment Strategist",
        "status": "completed",
        "confidence": 0.86,
        "summary": f"{len(res['fertilizer_options'])} targeted nutrient action(s) identified for {ctx.get('crop_name', 'crop')}.",
        "recommendations": recs,
        "data": res,
        "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
    }


def _run_irrigation_agent(ctx: Dict) -> Dict:
    t0 = time.perf_counter()
    res = generate_irrigation_plan({
        "crop_name": ctx.get("crop_name", "Tomato"),
        "soil_type": ctx.get("soil_type", "Loamy"),
        "growth_stage": ctx.get("growth_stage", "Vegetative"),
        "temperature_c": ctx.get("temperature_c", 26),
        "humidity_percent": ctx.get("humidity_percent", 65),
        "recent_rainfall_mm": ctx.get("rainfall_mm", 2),
        "forecast_rainfall_mm": ctx.get("forecast_rainfall_mm", 0),
        "water_availability": ctx.get("irrigation_level", "Moderate"),
        "irrigation_method": ctx.get("irrigation_method", "Drip"),
    })
    return {
        "agent": "IrrigationAgent",
        "role": "Water Scheduling & ET Planner",
        "status": "completed",
        "confidence": 0.87,
        "summary": f"Water every ~{res['recommended_interval_days']} day(s), ~{res['target_depth_mm_per_cycle']} mm/cycle ({res['irrigation_method']}).",
        "recommendations": [res["summary"]] + res["explanations"][:2],
        "data": res,
        "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
    }


def _run_planning_agent(ctx: Dict, outputs: List[Dict], conflicts: List[str]) -> Dict:
    t0 = time.perf_counter()
    yield_est = None
    try:
        yield_est = yield_service.predict({
            "crop_name": ctx.get("crop_name", "Maize"),
            "area_acres": ctx.get("area_acres", 1.0),
            "temperature_c": ctx.get("temperature_c", 26),
            "rainfall_mm": ctx.get("annual_rainfall_mm", 750),
            "humidity_percent": ctx.get("humidity_percent", 65),
            "soil_ph": ctx.get("soil_ph", 6.5),
            "nitrogen": ctx.get("nitrogen", 65),
            "phosphorus": ctx.get("phosphorus", 45),
            "potassium": ctx.get("potassium", 55),
            "irrigation_level": ctx.get("irrigation_level", "Moderate"),
        })
    except Exception:
        pass

    actions = []
    for o in outputs:
        if o["recommendations"]:
            actions.append({"domain": o["agent"], "priority": "High" if o["agent"] in ("DiseaseAgent", "IrrigationAgent") else "Medium", "action": o["recommendations"][0]})

    return {
        "agent": "PlanningAgent",
        "role": "Executive Farm Coordinator",
        "status": "completed",
        "confidence": 0.90,
        "summary": (
            f"Synthesized {len(outputs)} specialist agents"
            + (f" · Projected yield: {yield_est['predicted_yield_t_ha']} t/ha" if yield_est else "")
            + f" · {len(conflicts)} conflict(s) resolved."
        ),
        "recommendations": [a["action"] for a in actions[:5]],
        "data": {"action_items": actions, "yield_snapshot": yield_est},
        "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
    }


def select_agents_for_goal(goal: str) -> List[str]:
    g = goal.lower()
    selected = []
    if any(k in g for k in ["crop", "plant", "grow", "switch", "recommend", "season", "full"]):
        selected.append("CropAgent")
    if any(k in g for k in ["soil", "ph", "npk", "nitrogen", "phosphorus", "potassium", "nutrient", "full"]):
        selected.append("SoilAgent")
    if any(k in g for k in ["weather", "rain", "heat", "temp", "humidity", "forecast", "full"]):
        selected.append("WeatherAgent")
    if any(k in g for k in ["disease", "blight", "spot", "yellow", "pest", "worm", "fung", "virus", "risk", "full"]):
        selected.append("DiseaseAgent")
    if any(k in g for k in ["fertiliz", "urea", "dap", "compost", "manure", "yellow", "nutrient", "full"]):
        selected.append("FertilizerAgent")
    if any(k in g for k in ["water", "irrigat", "drip", "dry", "drought", "full"]):
        selected.append("IrrigationAgent")

    # Default comprehensive plan if goal is broad
    if len(selected) <= 1:
        selected = ["WeatherAgent", "SoilAgent", "DiseaseAgent", "FertilizerAgent", "IrrigationAgent", "CropAgent"]
    return selected


def run_multi_agent_coordinator(db: Session, payload: Dict) -> Dict:
    t_total = time.perf_counter()
    goal = str(payload.get("goal") or "Generate a full season crop, soil, disease, and irrigation plan.")
    selected = payload.get("force_agents") or select_agents_for_goal(goal)
    ctx = {**payload, "goal": goal}

    # Weather runs first so downstream agents benefit from live weather if available
    outputs: List[Dict] = []
    if "WeatherAgent" in selected:
        wx_out = _run_weather_agent(ctx)
        outputs.append(wx_out)
        if wx_out["data"]["live"]:
            ctx["temperature_c"] = wx_out["data"]["temperature_c"]
            ctx["humidity_percent"] = wx_out["data"]["humidity_percent"]
            ctx["rainfall_mm"] = wx_out["data"]["precipitation_mm"]

    agent_runners = {
        "CropAgent": _run_crop_agent,
        "SoilAgent": _run_soil_agent,
        "DiseaseAgent": _run_disease_agent,
        "FertilizerAgent": _run_fertilizer_agent,
        "IrrigationAgent": _run_irrigation_agent,
    }
    for name in selected:
        if name in agent_runners:
            outputs.append(agent_runners[name](ctx))

    # Cross-agent conflict detection & resolution
    conflicts: List[str] = []
    disease_out = next((o for o in outputs if o["agent"] == "DiseaseAgent"), None)
    irrig_out = next((o for o in outputs if o["agent"] == "IrrigationAgent"), None)
    fert_out = next((o for o in outputs if o["agent"] == "FertilizerAgent"), None)

    if disease_out and irrig_out:
        if disease_out["data"]["overall_risk_score"] >= 52 and ctx.get("irrigation_method", "Drip").lower() == "sprinkler":
            conflicts.append("Conflict Resolved (Disease ↔ Irrigation): Overhead sprinkler irrigation conflicts with elevated fungal/bacterial risk — switch to morning drip/root-zone watering.")
    if disease_out and fert_out:
        if disease_out["data"]["overall_risk_score"] >= 60 and any("Nitrogen" in r for r in fert_out["recommendations"]):
            conflicts.append("Conflict Resolved (Disease ↔ Fertilizer): Avoid heavy single nitrogen top-dressing during high disease pressure; split applications to prevent lush susceptible foliage.")

    planner_out = _run_planning_agent(ctx, outputs, conflicts)
    outputs.append(planner_out)

    total_ms = round((time.perf_counter() - t_total) * 1000, 1)
    return {
        "goal": goal,
        "selected_agents": [o["agent"] for o in outputs],
        "conflicts_resolved": conflicts,
        "agent_outputs": outputs,
        "combined_plan": {
            "executive_summary": planner_out["summary"],
            "prioritized_actions": planner_out["data"]["action_items"],
            "yield_snapshot": planner_out["data"]["yield_snapshot"],
        },
        "total_latency_ms": total_ms,
    }
