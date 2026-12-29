"""
AgriWise AI - Crop Yield Prediction & Smart Farming Simulator Service.
Uses the real trained scikit-learn RandomForestRegressor saved at weights/yield_model.joblib
with tree-ensemble percentile uncertainty bounds (p10 - p90) and honest CV metrics.
"""

import json
from pathlib import Path
from typing import Dict, List

import numpy as np

from app.world_crops_catalog import RAW_WORLD_CROPS

WEIGHTS_DIR = Path(__file__).resolve().parent.parent.parent / "ai_models" / "weights"
MODEL_PATH = WEIGHTS_DIR / "yield_model.joblib"
METRICS_PATH = WEIGHTS_DIR / "yield_model_metrics.json"

CROP_LOOKUP = {row[0].lower(): row for row in RAW_WORLD_CROPS}
IRRIGATION_MAP = {"low": 0.35, "rainfed": 0.35, "moderate": 0.65, "good": 0.90, "high": 1.0, "drip": 0.95}


class YieldPredictionService:
    def __init__(self):
        self._artifact = None
        self._loaded = False

    def _ensure_loaded(self):
        if self._loaded:
            return self._artifact
        if MODEL_PATH.exists():
            try:
                import joblib
                self._artifact = joblib.load(MODEL_PATH)
            except Exception:
                self._artifact = None
        self._loaded = True
        return self._artifact

    def get_metrics(self) -> Dict:
        art = self._ensure_loaded()
        if art is None:
            return {
                "ready": False,
                "model_type": None,
                "message": "Trained yield_model.joblib not found. Run backend/ai_models/train_yield_model.py.",
            }
        return {
            "ready": True,
            "model_type": "RandomForestRegressor (scikit-learn, 120 trees)",
            "provenance": art["provenance"],
            "n_samples": art["n_samples"],
            "cv_metrics": art["cv_metrics"],
            "feature_importances": art["feature_importances"],
        }

    def predict(self, payload: Dict) -> Dict:
        art = self._ensure_loaded()
        if art is None:
            raise RuntimeError("Yield model not trained yet. Run backend/ai_models/train_yield_model.py.")

        crop_name = str(payload.get("crop_name", "Maize")).strip()
        rec = CROP_LOOKUP.get(crop_name.lower())
        if rec:
            _n, _sci, cat, t_min, t_max, ph_min, ph_max, rain_yr, _soils, _seasons, water, _days, nl, nh, pl, ph, kl, kh = rec
        else:
            cat, t_min, t_max, ph_min, ph_max, rain_yr, nl, nh, pl, ph, kl, kh = (
                "Cereal", 18, 28, 6.0, 7.0, 700, 50, 90, 30, 55, 30, 60
            )

        base_y = art["crop_specific_base"].get(rec[0] if rec else crop_name, art["category_base_yield"].get(cat, 5.0))
        if cat == "Plantation & Sugar" and crop_name.lower() != "sugarcane":
            base_y = 2.5

        t_opt = 0.5 * (t_min + t_max)
        ph_opt = 0.5 * (ph_min + ph_max)
        n_opt = 0.5 * (nl + nh)
        p_opt = 0.5 * (pl + ph)
        k_opt = 0.5 * (kl + kh)
        rain_opt = max(250.0, float(rain_yr))

        temp = float(payload.get("temperature_c", t_opt))
        rain = float(payload.get("rainfall_mm", rain_opt))
        humidity = float(payload.get("humidity_percent", 65.0))
        soil_ph = float(payload.get("soil_ph", ph_opt))
        n = float(payload.get("nitrogen", n_opt))
        p = float(payload.get("phosphorus", p_opt))
        k = float(payload.get("potassium", k_opt))
        area_acres = float(payload.get("area_acres", 1.0))
        irrig_raw = str(payload.get("irrigation_level", "Moderate")).lower()
        irrig_score = IRRIGATION_MAP.get(irrig_raw, 0.65)

        cat_idx = art["categories"].index(cat) if cat in art["categories"] else 0
        row = [[
            cat_idx,
            base_y,
            abs(temp - t_opt),
            rain / rain_opt,
            abs(soil_ph - ph_opt),
            n / max(n_opt, 1),
            p / max(p_opt, 1),
            k / max(k_opt, 1),
            humidity,
            irrig_score,
        ]]

        rf = art["model"]
        # True tree-ensemble uncertainty distribution across all 120 decision trees
        tree_preds = np.array([tree.predict(row)[0] for tree in rf.estimators_], dtype=np.float64)
        mean_pred = float(np.mean(tree_preds))
        p10 = float(np.percentile(tree_preds, 10))
        p90 = float(np.percentile(tree_preds, 90))

        hectares = area_acres * 0.404686
        total_tonnes = round(mean_pred * hectares, 2)
        ratio_vs_opt = round(min(130.0, (mean_pred / max(base_y, 0.1)) * 100), 1)

        factors = []
        if abs(temp - t_opt) > 5:
            factors.append(f"Temperature ({temp:.1f}°C) deviates from ideal ({t_min}–{t_max}°C).")
        if abs(soil_ph - ph_opt) > 0.7:
            factors.append(f"Soil pH ({soil_ph:.1f}) is outside optimal range ({ph_min}–{ph_max}).")
        if rain / rain_opt < 0.65 and irrig_score < 0.7:
            factors.append("Low seasonal rainfall with limited irrigation is likely reducing yield.")
        if n / max(n_opt, 1) < 0.7:
            factors.append("Nitrogen appears below optimal crop target; split application may lift yield.")
        if not factors:
            factors.append("Soil, moisture, and climate inputs align closely with target crop envelopes.")

        return {
            "crop_name": rec[0] if rec else crop_name,
            "category": cat,
            "area_acres": area_acres,
            "predicted_yield_t_ha": round(mean_pred, 2),
            "lower_bound_t_ha": round(max(0.1, p10), 2),
            "upper_bound_t_ha": round(p90, 2),
            "total_estimated_tonnes": total_tonnes,
            "potential_pct": ratio_vs_opt,
            "reference_baseline_t_ha": round(base_y, 2),
            "limiting_factors": factors,
            "model_used": "RandomForestRegressor (yield_model.joblib)",
            "cv_metrics": art["cv_metrics"],
            "feature_importances": art["feature_importances"],
            "provenance": art["provenance"],
        }

    def simulate(self, baseline: Dict, scenarios: List[Dict]) -> Dict:
        base_out = self.predict(baseline)
        comparisons = []
        for idx, sc in enumerate(scenarios):
            merged = {**baseline, **sc}
            out = self.predict(merged)
            delta = round(out["predicted_yield_t_ha"] - base_out["predicted_yield_t_ha"], 2)
            delta_pct = round((delta / max(base_out["predicted_yield_t_ha"], 0.05)) * 100, 1)
            comparisons.append({
                "label": sc.get("label") or f"Scenario {idx + 1}",
                "inputs": merged,
                "result": out,
                "delta_t_ha": delta,
                "delta_pct": delta_pct,
            })
        return {"baseline": base_out, "scenarios": comparisons}


yield_service = YieldPredictionService()
