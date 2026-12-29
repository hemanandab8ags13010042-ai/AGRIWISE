"""
AgriWise AI - Smart Irrigation Schedule Planner.

Calculates indicative watering frequency and relative water demand using crop profile,
soil water-holding capacity, growth stage coefficient, temperature, humidity, and rainfall.
"""

from typing import Dict, List
from app.world_crops_catalog import build_crop_water_intervals


CROP_BASE_INTERVAL = build_crop_water_intervals()

SOIL_FACTOR = {
    "sandy": 0.70,
    "sandy loam": 0.85,
    "loamy": 1.0,
    "silt loam": 1.05,
    "clay loam": 1.20,
    "clay": 1.35,
    "black clay": 1.35,
}

STAGE_DEMAND = {
    "seedling": ("Light & Frequent", 0.70),
    "vegetative": ("Moderate", 1.00),
    "flowering": ("Critical / High", 1.20),
    "fruiting": ("Critical / High", 1.25),
    "grain filling": ("High", 1.15),
    "maturity": ("Reduced", 0.65),
}


def generate_irrigation_plan(payload: Dict) -> Dict:
    crop = payload["crop_name"].strip()
    soil = payload["soil_type"].strip()
    stage = payload["growth_stage"].strip()
    temp = float(payload["temperature_c"])
    humidity = float(payload["humidity_percent"])
    recent_rain = float(payload.get("recent_rainfall_mm", 0))
    forecast_rain = float(payload.get("forecast_rainfall_mm", 0))
    water_avail = payload.get("water_availability", "Moderate").strip()
    method = payload.get("irrigation_method", "Drip").strip()

    base_days = CROP_BASE_INTERVAL.get(crop.lower(), 4.0)
    soil_mult = SOIL_FACTOR.get(soil.lower(), 1.0)
    stage_label, stage_kc = STAGE_DEMAND.get(stage.lower(), ("Moderate", 1.0))

    # Evapotranspiration proxy adjustment
    heat_mult = 0.72 if temp >= 34 else (0.85 if temp >= 29 else (1.15 if temp <= 18 else 1.0))
    hum_mult = 0.88 if humidity < 40 else (1.12 if humidity > 80 else 1.0)

    interval_days = max(1, min(14, round(base_days * soil_mult * heat_mult * hum_mult / max(stage_kc, 0.6))))
    rain_total = recent_rain + forecast_rain

    skip_next = rain_total >= 15
    if skip_next:
        next_note = (
            f"Pause the next scheduled watering cycle: {rain_total:.0f} mm combined recent/forecast rainfall "
            "covers short-term root-zone moisture. Re-check topsoil moisture before resuming."
        )
    else:
        next_note = f"Check soil moisture 5–10 cm below the surface and irrigate early morning every ~{interval_days} day(s)."

    est_depth_mm = round(max(8.0, min(42.0, 14.0 * stage_kc * (1.2 if temp > 30 else 1.0) * soil_mult)), 1)
    if method.lower() == "drip":
        est_depth_mm = round(est_depth_mm * 0.78, 1)

    # Build 7-day illustrative schedule
    days = ["Day 1 (Today)", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"]
    schedule: List[Dict] = []
    for idx, day_label in enumerate(days):
        if idx == 0 and skip_next:
            schedule.append({
                "day": day_label,
                "action": "Hold / Monitor Soil",
                "timing": "Morning check",
                "target_depth_mm": 0,
                "reason": "Sufficient recent or forecast rainfall.",
            })
        elif (idx % interval_days == 0) and not (idx == 0 and skip_next):
            schedule.append({
                "day": day_label,
                "action": f"Irrigate ({method})",
                "timing": "5:30 AM – 8:00 AM",
                "target_depth_mm": est_depth_mm,
                "reason": f"{stage} stage demand with {temp:.0f}°C temp & {humidity:.0f}% humidity.",
            })
        else:
            schedule.append({
                "day": day_label,
                "action": "No Irrigation",
                "timing": "Visual check only",
                "target_depth_mm": 0,
                "reason": f"{soil} soil retains moisture between cycles.",
            })

    explanations = [
        f"Growth stage '{stage}' carries a '{stage_label}' moisture sensitivity factor.",
        f"{soil} soil adjustment factor ({soil_mult:.2f}×) reflects water-holding vs. drainage rate.",
        f"Using {method} irrigation reduces evaporation losses compared to midday overhead watering."
        if method.lower() == "drip"
        else f"Consider transitioning sensitive crops to drip irrigation to lower foliar disease risk.",
    ]
    if water_avail.lower() == "low":
        explanations.append(
            "Limited water supply detected: prioritize mulching, early-morning cycles, and critical flowering/fruiting windows."
        )

    return {
        "crop_name": crop,
        "soil_type": soil,
        "growth_stage": stage,
        "irrigation_method": method,
        "recommended_interval_days": interval_days,
        "target_depth_mm_per_cycle": est_depth_mm,
        "stage_demand_level": stage_label,
        "rain_pause_recommended": skip_next,
        "summary": next_note,
        "seven_day_schedule": schedule,
        "explanations": explanations,
        "disclaimer": (
            "This schedule is an indicative decision-support estimate. Always verify actual soil moisture "
            "at root depth with a soil probe, tensiometer, or hand-feel check."
        ),
    }
