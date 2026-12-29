"""
AgriWise AI - Location- & Crop-Aware Disease and Pest Risk Monitoring Engine.

Combines:
1. Live Open-Meteo weather (exact coordinates, current temp/RH/rain/wind + 7-day daily forecast).
2. Live Gemini API (gemini-3.5-flash-lite) regional pest & disease assessment calibrated
   specifically to the exact crop, district/region, climate, season, and field observations.
3. Smooth continuous epidemiological math fallback (no flat clamping) if Gemini is unavailable.
"""

from datetime import datetime
import json
import math
from typing import Dict, List, Optional

import httpx

from app.config import get_settings
from app.services.weather_service import fetch_weather_summary
from app.world_crops_catalog import RAW_WORLD_CROPS

settings = get_settings()
CROP_META = {row[0].lower(): row for row in RAW_WORLD_CROPS}

CROP_PROFILES = {
    "rice": (1.20, 0.25, 1.30, 0.65, 1.20),
    "wheat": (1.30, 0.30, 0.60, 0.70, 0.92),
    "maize": (1.15, 0.45, 0.72, 0.78, 1.25),
    "tomato": (1.18, 1.32, 1.20, 1.22, 1.05),
    "potato": (1.12, 1.40, 0.90, 0.88, 1.02),
    "cotton": (0.85, 0.30, 1.12, 1.28, 1.35),
    "pepper": (1.02, 1.08, 1.28, 1.25, 1.12),
    "mango": (1.25, 0.35, 0.82, 0.50, 1.22),
    "banana": (1.30, 0.35, 1.10, 1.05, 0.98),
    "grape": (1.32, 1.22, 0.62, 0.58, 0.96),
    "apple": (1.30, 0.52, 1.10, 0.48, 1.12),
    "soybean": (1.20, 0.65, 0.82, 1.00, 1.12),
    "sugarcane": (1.10, 0.30, 0.86, 0.78, 1.28),
}

CATEGORY_DEFAULT_WEIGHTS = {
    "Cereal": (1.10, 0.35, 0.80, 0.68, 1.10),
    "Legume": (1.15, 0.60, 0.82, 1.00, 1.08),
    "Root & Tuber": (1.05, 1.20, 0.95, 0.82, 0.98),
    "Vegetable": (1.15, 1.10, 1.15, 1.10, 1.06),
    "Fruit": (1.20, 0.58, 0.86, 0.62, 1.12),
    "Nut & Oilseed": (1.10, 0.42, 0.72, 0.78, 1.06),
    "Fiber Crop": (0.88, 0.35, 1.02, 1.15, 1.22),
    "Plantation & Sugar": (1.15, 0.52, 0.82, 0.72, 1.15),
    "Spice & Herb": (1.18, 0.85, 1.00, 0.68, 0.96),
    "Forage & Specialty": (0.82, 0.38, 0.62, 0.58, 0.88),
}


def _score_band(score: float) -> str:
    if score >= 75:
        return "Critical"
    if score >= 52:
        return "High"
    if score >= 28:
        return "Moderate"
    return "Low"


def _bell(val: float, center: float, width: float) -> float:
    return math.exp(-(((val - center) / max(width, 1e-3)) ** 2))


def _clamp(val: float, lo: float = 5.0, hi: float = 95.0) -> float:
    return round(max(lo, min(hi, val)), 1)


def _fetch_gemini_regional_risk(
    crop_name: str,
    cat: str,
    location: str,
    temp: float,
    hum: float,
    rain: float,
    wind: float,
    obs: str,
) -> Optional[Dict]:
    api_key = (settings.gemini_api_key or "").strip()
    if not api_key:
        return None

    month_name = datetime.now().strftime("%B")
    prompt = f"""You are an expert regional agricultural entomologist and plant pathologist.
Assess the CURRENT pest and disease risk for:
- Crop: {crop_name} ({cat})
- Exact Location / Area: {location}
- Current Month: {month_name}
- Live Weather: {temp:.1f}°C, {hum:.0f}% relative humidity, {rain:.1f} mm rain, {wind:.1f} km/h wind
- Field Observations: {obs or "None reported"}

Return STRICT valid JSON ONLY (no markdown fences) reflecting realistic regional agro-ecology for {location} in {month_name}.
Do NOT return extreme 95-100% scores unless conditions genuinely cause a severe outbreak. Calibrate scores between 8 and 88 realistically based on the crop, geography, season, humidity, and temperature.

JSON schema:
{{
  "fungal_score": 32,
  "fungal_threat": "Specific fungal disease common for this crop in this region",
  "oomycete_score": 12,
  "oomycete_threat": "Specific oomycete/water-mold threat or 'Low risk in current climate'",
  "bacterial_score": 28,
  "bacterial_threat": "Specific bacterial disease common for this crop/area",
  "viral_score": 54,
  "viral_threat": "Specific viral disease & vector common in this area",
  "pest_score": 61,
  "pest_threat": "Specific insect pests/borers/sucking pests prevalent for this crop in {location}",
  "regional_pests": [
    {{"name": "Pest/Disease Name", "risk_pct": 61, "why_in_this_area": "1 short sentence tied to {location} climate & {month_name}", "control": "Specific organic & registered pesticide/active ingredient"}}
  ],
  "risk_drivers": [
    "Driver 1 tied specifically to {location} weather & {crop_name}",
    "Driver 2"
  ],
  "recommended_actions": [
    "Practical action 1 naming specific biological/chemical options for this area",
    "Practical action 2"
  ]
}}"""

    model_chain = []
    for m in [settings.gemini_model, "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"]:
        if m and m not in model_chain:
            model_chain.append(m)

    body = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.25, "maxOutputTokens": 1000, "responseMimeType": "application/json"},
    }
    retryable = {429, 500, 502, 503, 504}
    for candidate in model_chain:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{candidate}:generateContent"
        try:
            resp = httpx.post(url, params={"key": api_key}, json=body, timeout=22.0)
            if resp.status_code == 200:
                raw = resp.json().get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "{}")
                cleaned = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
                data = json.loads(cleaned)
                if isinstance(data, dict) and "pest_score" in data:
                    data["_used_model"] = candidate
                    return data
                continue
            if resp.status_code not in retryable:
                return None
        except Exception:
            continue
    return None


def compute_disease_risk(payload: Dict) -> Dict:
    crop_raw = str(payload.get("crop_name", "Tomato")).strip()
    crop_key = crop_raw.lower()
    location = str(payload.get("location") or "").strip()
    use_live = bool(payload.get("use_live_weather", False))

    weather = None
    if use_live and (location or payload.get("latitude") is not None):
        weather = fetch_weather_summary(
            location=location,
            latitude=payload.get("latitude"),
            longitude=payload.get("longitude"),
        )

    temp = float(weather["temperature_c"] if (weather and weather["live"]) else payload.get("temperature_c", 26.0))
    hum = float(weather["humidity_percent"] if (weather and weather["live"]) else payload.get("humidity_percent", 72.0))
    rain = float(weather["precipitation_mm"] if (weather and weather["live"]) else payload.get("rainfall_mm", 5.0))
    wind = float(weather.get("wind_kmh", 8.0) if (weather and weather["live"]) else 8.0)
    resolved_loc = (weather["location"] if (weather and weather.get("location")) else location) or "Manual Inputs"
    obs = str(payload.get("field_observations", "")).strip()
    obs_l = obs.lower()

    meta = CROP_META.get(crop_key)
    if meta:
        crop_name, _sci, cat, t_min, t_max, _ph_min, _ph_max, _rain_yr, _soils, _seasons, water = meta[:11]
    else:
        crop_name, cat, t_min, t_max, water = crop_raw, "Vegetable", 18, 30, "Moderate"

    w_fungal, w_oomy, w_bact, w_viral, w_pest = CROP_PROFILES.get(
        crop_key, CATEGORY_DEFAULT_WEIGHTS.get(cat, (1.0, 0.8, 0.9, 0.9, 1.0))
    )

    water_wet_mod = {"High": 0.85, "Moderate-High": 0.96, "Moderate": 1.0, "Low-Moderate": 1.10, "Low": 1.18}.get(water, 1.0)
    water_dry_mod = {"High": 1.18, "Moderate-High": 1.08, "Moderate": 1.0, "Low-Moderate": 0.88, "Low": 0.78}.get(water, 1.0)

    wet_obs = 8 if any(k in obs_l for k in ["dew", "wet", "fog", "stagnant", "rain"]) else 0
    spot_obs = 12 if any(k in obs_l for k in ["spot", "blight", "lesion", "mold", "rust", "yellow"]) else 0
    pest_obs = 14 if any(k in obs_l for k in ["whitefly", "aphid", "worm", "borer", "hole", "curl", "mite"]) else 0

    def math_calc(t: float, h: float, r: float):
        t_stress = max(0.0, (t_min - t) * 1.3, (t - t_max) * 1.2)
        fungal = (6 + 30 * _bell(t, 24.5, 8.5) + 32 * max(0.0, (h - 32.0) / 68.0) ** 1.2 + 14 * min(1.0, r / 12.0) + wet_obs * 0.4 + spot_obs * 0.5) * w_fungal * (0.92 + 0.08 * water_wet_mod)
        oomy = (3 + 34 * _bell(t, 17.5, 6.0) + 34 * max(0.0, (h - 48.0) / 52.0) ** 1.4 + 16 * min(1.0, r / 10.0) + wet_obs * 0.5 + spot_obs * 0.4) * w_oomy * water_wet_mod
        bact = (5 + 26 * _bell(t, 28.5, 8.0) + 28 * max(0.0, (h - 30.0) / 70.0) ** 1.15 + 22 * min(1.0, r / 10.0) + spot_obs * 0.35) * w_bact
        viral = (6 + 26 * _bell(t, 30.5, 8.5) + 24 * max(0.0, (82.0 - h) / 62.0) ** 1.2 + 10 * math.exp(-r / 4.5) + pest_obs * 0.7 + t_stress * 0.45) * w_viral * water_dry_mod
        pest = (8 + 28 * _bell(t, 29.0, 9.0) + 14 * _bell(h, 52.0, 25.0) + 8 * math.exp(-r / 8.0) + pest_obs * 0.8 + t_stress * 0.4) * w_pest
        return {
            "fungal": _clamp(fungal),
            "oomycete_late_blight": _clamp(oomy),
            "bacterial": _clamp(bact),
            "viral_vectors": _clamp(viral),
            "insect_pests": _clamp(pest),
        }, round(t_stress, 1)

    base_scores, t_stress = math_calc(temp, hum, rain)

    # Enrich with LIVE Gemini regional pest & disease assessment for the exact area!
    gemini_regional = None
    if resolved_loc != "Manual Inputs":
        gemini_regional = _fetch_gemini_regional_risk(crop_name, cat, resolved_loc, temp, hum, rain, wind, obs)

    if gemini_regional:
        risks = {
            "fungal": _clamp(float(gemini_regional.get("fungal_score", base_scores["fungal"]))),
            "oomycete_late_blight": _clamp(float(gemini_regional.get("oomycete_score", base_scores["oomycete_late_blight"]))),
            "bacterial": _clamp(float(gemini_regional.get("bacterial_score", base_scores["bacterial"]))),
            "viral_vectors": _clamp(float(gemini_regional.get("viral_score", base_scores["viral_vectors"]))),
            "insect_pests": _clamp(float(gemini_regional.get("pest_score", base_scores["insect_pests"]))),
        }
        threats = {
            "fungal": str(gemini_regional.get("fungal_threat") or "Regional Leaf Spot / Mildew"),
            "oomycete_late_blight": str(gemini_regional.get("oomycete_threat") or "Water Mold / Blight"),
            "bacterial": str(gemini_regional.get("bacterial_threat") or "Bacterial Spot / Wilt"),
            "viral_vectors": str(gemini_regional.get("viral_threat") or "Whitefly / Aphid Vectors"),
            "insect_pests": str(gemini_regional.get("pest_threat") or "Regional Borers / Sucking Pests"),
        }
        regional_pests = gemini_regional.get("regional_pests") or []
        drivers = list(gemini_regional.get("risk_drivers") or [])
        actions = list(gemini_regional.get("recommended_actions") or [])
        wx_label = {
            "open_meteo_live": "Open-Meteo",
            "met_norway_live": "MET Norway",
            "wttr_live": "wttr.in",
        }.get(weather["source"] if weather else "", "Weather")
        used_model = gemini_regional.get("_used_model") or settings.gemini_model
        risk_engine = f"{wx_label} + {used_model} Regional Intelligence"
    else:
        risks = base_scores
        threats = {
            "fungal": f"{crop_name} Leaf Spot, Rust & Mildew",
            "oomycete_late_blight": f"Water Mold / Downy Blight ({cat})",
            "bacterial": f"Bacterial Spot / Wilt ({crop_name})",
            "viral_vectors": f"Viral Vectors (Whitefly / Aphid on {crop_name})",
            "insect_pests": f"Borers, Caterpillars & Sucking Pests ({crop_name})",
        }
        regional_pests = []
        drivers = [
            f"Calibrated for {crop_name} ({cat}, ideal {t_min}–{t_max}°C, water need: {water}).",
            f"Location weather: {resolved_loc} — {temp:.1f}°C, {hum:.0f}% RH, {rain:.1f} mm rain.",
        ]
        actions = [
            f"Priority check for {crop_name} in {resolved_loc}: inspect for {threats[max(risks, key=risks.get)]}.",
            "Use morning root-zone irrigation when humidity is high, and monitor leaf undersides for sucking pests during warm dry spells.",
        ]
        risk_engine = "Agronomic Weather Model (Fallback)"

    overall = round(max(risks.values()), 1)

    # Anchor 7-day curve to the calibrated regional baseline using Open-Meteo daily deltas
    forecast_curve = []
    daily_list = weather.get("forecast_7d") if (weather and weather.get("forecast_7d")) else []
    if daily_list:
        for d in daily_list:
            t_max_d = d.get("temp_max") if d.get("temp_max") is not None else temp + 2
            t_min_d = d.get("temp_min") if d.get("temp_min") is not None else temp - 4
            t_mid = 0.55 * float(t_max_d) + 0.45 * float(t_min_d)
            h_d = float(d.get("humidity") if d.get("humidity") is not None else hum)
            r_d = float(d.get("rain_mm") or 0.0)
            sc, _ = math_calc(t_mid, h_d, r_d)
            # Apply smooth daily delta around today's calibrated score
            d_fungal = _clamp(risks["fungal"] + (sc["fungal"] - base_scores["fungal"]) * 0.9)
            d_pest = _clamp(risks["insect_pests"] + (sc["insect_pests"] - base_scores["insect_pests"]) * 0.9)
            d_viral = _clamp(risks["viral_vectors"] + (sc["viral_vectors"] - base_scores["viral_vectors"]) * 0.9)
            d_overall = round(max(d_fungal, d_pest, d_viral, risks["bacterial"]), 1)
            forecast_curve.append({
                "date": d["date"],
                "overall_risk": d_overall,
                "fungal": d_fungal,
                "pest": d_pest,
                "viral": d_viral,
                "temp_c": round(t_mid, 1),
                "humidity": round(h_d, 0),
                "rain_mm": round(r_d, 1),
            })
    else:
        for i in range(1, 8):
            dt = math.sin(i * 0.9) * 2.0
            dh = math.cos(i * 0.8) * 6.0
            sc, _ = math_calc(temp + dt, min(95, max(20, hum + dh)), rain)
            d_fungal = _clamp(risks["fungal"] + (sc["fungal"] - base_scores["fungal"]))
            d_pest = _clamp(risks["insect_pests"] + (sc["insect_pests"] - base_scores["insect_pests"]))
            forecast_curve.append({
                "date": f"Day {i}",
                "overall_risk": round(max(d_fungal, d_pest, risks["viral_vectors"]), 1),
                "fungal": d_fungal,
                "pest": d_pest,
                "temp_c": round(temp + dt, 1),
                "humidity": round(min(95, max(20, hum + dh)), 0),
                "rain_mm": round(rain, 1),
            })

    return {
        "crop_name": crop_name,
        "crop_category": cat,
        "water_needs": water,
        "ideal_temp_range": f"{t_min}–{t_max}°C",
        "heat_or_cold_stress_score": t_stress,
        "location": resolved_loc,
        "weather_source": weather["source"] if weather else "manual_input",
        "risk_engine": risk_engine,
        "weather_snapshot": {
            "temperature_c": round(temp, 1),
            "humidity_percent": round(hum, 1),
            "rainfall_mm": round(rain, 1),
            "wind_kmh": round(wind, 1),
        },
        "overall_risk_score": overall,
        "overall_risk_level": _score_band(overall),
        "risk_breakdown": [
            {"category": f"Fungal — {threats['fungal']}", "score": risks["fungal"], "level": _score_band(risks["fungal"])},
            {"category": f"Oomycete — {threats['oomycete_late_blight']}", "score": risks["oomycete_late_blight"], "level": _score_band(risks["oomycete_late_blight"])},
            {"category": f"Bacterial — {threats['bacterial']}", "score": risks["bacterial"], "level": _score_band(risks["bacterial"])},
            {"category": f"Viral Vectors — {threats['viral_vectors']}", "score": risks["viral_vectors"], "level": _score_band(risks["viral_vectors"])},
            {"category": f"Insect Pests — {threats['insect_pests']}", "score": risks["insect_pests"], "level": _score_band(risks["insect_pests"])},
        ],
        "regional_pests": regional_pests,
        "risk_drivers": drivers,
        "forecast_curve": forecast_curve,
        "recommended_actions": actions,
    }
