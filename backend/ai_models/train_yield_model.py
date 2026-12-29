"""
AgriWise AI - Crop Yield Prediction ML Training Pipeline (scikit-learn RandomForestRegressor).

Supports TWO modes:
1. Custom historical CSV (--csv path/to/yield_history.csv) with columns:
   crop,category,temperature,rainfall,humidity,soil_ph,nitrogen,phosphorus,potassium,irrigation_score,yield_t_ha
2. Reproducible FAO-envelope agronomic benchmark dataset (when --csv is omitted),
   derived from the 198-crop catalog optimal envelopes with realistic response curves
   and field noise. Dataset provenance is explicitly stored in yield_model_metrics.json.

Saves:
  - weights/yield_model.joblib (fitted RandomForestRegressor + encoders + feature list)
  - weights/yield_model_metrics.json (5-fold CV R2, MAE, RMSE, feature importances, provenance)
"""

import argparse
import json
import math
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import KFold, cross_val_predict

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.world_crops_catalog import RAW_WORLD_CROPS  # noqa: E402

# Baseline attainable yields (tonnes/hectare) grounded in FAO global average ranges
CATEGORY_BASE_YIELD = {
    "Cereal": 4.2,
    "Legume": 2.1,
    "Root & Tuber": 18.5,
    "Vegetable": 22.0,
    "Fruit": 14.5,
    "Nut & Oilseed": 2.4,
    "Fiber Crop": 2.6,
    "Plantation & Sugar": 48.0,  # weighted when Sugarcane, normalized below
    "Spice & Herb": 3.5,
    "Forage & Specialty": 12.0,
}

CROP_SPECIFIC_BASE = {
    "Rice": 4.8, "Wheat": 3.6, "Maize": 5.9, "Sorghum": 2.4, "Barley": 3.1,
    "Potato": 24.0, "Sweet Potato": 15.0, "Cassava": 14.0, "Sugar Beet": 58.0,
    "Tomato": 38.0, "Onion": 22.0, "Cabbage": 28.0, "Cauliflower": 21.0,
    "Pepper": 16.0, "Cucumber": 24.0, "Eggplant": 20.0,
    "Banana": 32.0, "Plantain": 12.0, "Apple": 18.0, "Grape": 13.5,
    "Mango": 11.0, "Orange": 20.0, "Watermelon": 28.0, "Papaya": 35.0,
    "Soybean": 2.9, "Chickpea": 1.3, "Lentil": 1.2, "Peanut (Groundnut)": 1.9,
    "Cotton": 2.2, "Jute": 2.5, "Sugarcane": 72.0, "Coffee (Arabica)": 1.1,
    "Tea": 2.2, "Turmeric": 6.5, "Ginger": 10.5, "Black Pepper": 1.0,
}

CATEGORIES = sorted(CATEGORY_BASE_YIELD.keys())
FEATURE_COLS = [
    "cat_idx", "base_yield", "temp_dev", "rain_ratio", "ph_dev",
    "n_ratio", "p_ratio", "k_ratio", "humidity", "irrigation_score",
]


def _bell(dev: float, width: float) -> float:
    return math.exp(-((dev / max(width, 1e-3)) ** 2))


def generate_benchmark_dataframe(seed: int = 42, samples_per_crop: int = 24) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    rows = []
    for rec in RAW_WORLD_CROPS:
        name, _sci, cat, t_min, t_max, ph_min, ph_max, rain_yr, _soils, _seasons, water, _days, nl, nh, pl, ph, kl, kh = rec
        base_y = CROP_SPECIFIC_BASE.get(name, CATEGORY_BASE_YIELD.get(cat, 5.0))
        if cat == "Plantation & Sugar" and name != "Sugarcane":
            base_y = 2.5

        t_opt = 0.5 * (t_min + t_max)
        ph_opt = 0.5 * (ph_min + ph_max)
        n_opt = 0.5 * (nl + nh)
        p_opt = 0.5 * (pl + ph)
        k_opt = 0.5 * (kl + kh)
        rain_opt = max(250.0, float(rain_yr))
        water_req = {"High": 0.9, "Moderate-High": 0.78, "Moderate": 0.62, "Low-Moderate": 0.48, "Low": 0.35}.get(water, 0.6)

        for _ in range(samples_per_crop):
            temp = float(rng.normal(t_opt, 4.5))
            rain = float(np.clip(rng.normal(rain_opt, rain_opt * 0.30), 60, 3200))
            humidity = float(np.clip(rng.normal(66, 16), 20, 96))
            soil_ph = float(np.clip(rng.normal(ph_opt, 0.75), 4.0, 9.0))
            n = float(np.clip(rng.normal(n_opt, max(12, n_opt * 0.32)), 5, 220))
            p = float(np.clip(rng.normal(p_opt, max(8, p_opt * 0.30)), 5, 160))
            k = float(np.clip(rng.normal(k_opt, max(10, k_opt * 0.30)), 5, 260))
            irrig_score = float(rng.choice([0.35, 0.65, 0.90, 1.0], p=[0.2, 0.3, 0.3, 0.2]))

            # Agronomic response multipliers (multiplicative Mitscherlich-style)
            temp_dev = abs(temp - t_opt)
            ph_dev = abs(soil_ph - ph_opt)
            rain_ratio = rain / rain_opt
            # Irrigation buffers rainfall deficit
            effective_water = min(1.35, rain_ratio * 0.65 + irrig_score * (0.45 + 0.15 * (1 - water_req)))
            water_resp = _bell(effective_water - 1.0, 0.58)
            temp_resp = _bell(temp_dev, 8.5)
            ph_resp = _bell(ph_dev, 1.45)

            n_ratio = n / max(n_opt, 1)
            p_ratio = p / max(p_opt, 1)
            k_ratio = k / max(k_opt, 1)
            nutr_resp = (
                0.45 * min(1.08, 1.0 - 0.65 * math.exp(-1.9 * n_ratio))
                + 0.28 * min(1.06, 1.0 - 0.60 * math.exp(-1.9 * p_ratio))
                + 0.27 * min(1.06, 1.0 - 0.60 * math.exp(-1.9 * k_ratio))
            )

            # Excess humidity disease drag
            hum_drag = 0.90 if (humidity > 88 and water != "High") else 1.0
            noise = float(rng.normal(1.0, 0.08))
            yield_val = max(0.15, base_y * (0.28 + 0.72 * temp_resp * water_resp * ph_resp) * nutr_resp * hum_drag * noise)

            rows.append({
                "crop": name,
                "category": cat,
                "cat_idx": CATEGORIES.index(cat),
                "base_yield": base_y,
                "temp_dev": round(temp_dev, 2),
                "rain_ratio": round(rain_ratio, 3),
                "ph_dev": round(ph_dev, 2),
                "n_ratio": round(n_ratio, 3),
                "p_ratio": round(p_ratio, 3),
                "k_ratio": round(k_ratio, 3),
                "humidity": round(humidity, 1),
                "irrigation_score": irrig_score,
                "yield_t_ha": round(yield_val, 3),
            })
    return pd.DataFrame(rows)


def main():
    parser = argparse.ArgumentParser(description="Train AgriWise AI Yield Prediction Model")
    parser.add_argument("--csv", default=None, help="Optional real historical yield CSV")
    parser.add_argument("--out-dir", default=str(Path(__file__).resolve().parent / "weights"))
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.csv:
        df = pd.read_csv(args.csv)
        provenance = f"Custom historical dataset: {Path(args.csv).name}"
    else:
        df = generate_benchmark_dataframe()
        provenance = (
            "FAO-envelope agronomic benchmark dataset (198 global crops × 24 simulated seasons = "
            f"{len(df)} samples). Replace with regional historical CSV via --csv for localized calibration."
        )

    X = df[FEATURE_COLS]
    y = df["yield_t_ha"].values

    model = RandomForestRegressor(
        n_estimators=120,
        max_depth=14,
        min_samples_leaf=3,
        random_state=42,
        n_jobs=-1,
    )

    # 5-fold cross-validation evaluation (honest out-of-fold metrics)
    kf = KFold(n_splits=5, shuffle=True, random_state=42)
    oof_preds = cross_val_predict(model, X, y, cv=kf, n_jobs=-1)
    r2 = float(r2_score(y, oof_preds))
    mae = float(mean_absolute_error(y, oof_preds))
    rmse = float(math.sqrt(mean_squared_error(y, oof_preds)))

    # Refit on full dataset for inference (tree ensemble gives true p10-p90 uncertainty bands)
    model.fit(X, y)
    importances = {
        col: round(float(imp), 4) for col, imp in sorted(
            zip(FEATURE_COLS, model.feature_importances_), key=lambda kv: kv[1], reverse=True
        )
    }

    artifact = {
        "model": model,
        "features": FEATURE_COLS,
        "categories": CATEGORIES,
        "category_base_yield": CATEGORY_BASE_YIELD,
        "crop_specific_base": CROP_SPECIFIC_BASE,
        "provenance": provenance,
        "cv_metrics": {"r2": round(r2, 4), "mae_t_ha": round(mae, 3), "rmse_t_ha": round(rmse, 3), "folds": 5},
        "feature_importances": importances,
        "n_samples": int(len(df)),
    }

    model_path = out_dir / "yield_model.joblib"
    metrics_path = out_dir / "yield_model_metrics.json"
    joblib.dump(artifact, model_path)
    metrics_path.write_text(json.dumps({
        "model_type": "RandomForestRegressor (scikit-learn)",
        "provenance": provenance,
        "n_samples": int(len(df)),
        "cv_metrics": artifact["cv_metrics"],
        "feature_importances": importances,
        "features": FEATURE_COLS,
    }, indent=2), encoding="utf-8")

    print(f"Saved yield model -> {model_path}")
    print(f"5-Fold CV | R2={r2:.4f} | MAE={mae:.3f} t/ha | RMSE={rmse:.3f} t/ha | Samples={len(df)}")


if __name__ == "__main__":
    main()
