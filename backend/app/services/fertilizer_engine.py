"""
AgriWise AI - Safe Soil & Fertilizer Guidance Engine.

Provides nutrient status analysis, deficiency risk explanations, organic/mineral options,
and soil care principles. Explicitly avoids fabricating unsafe chemical dosage prescriptions.
"""

from typing import Dict, List
from app.world_crops_catalog import build_crop_npk_targets


CROP_TARGETS = build_crop_npk_targets()

DEFAULT_TARGET = {"N": (55, 95), "P": (35, 65), "K": (40, 80), "ph": (6.0, 7.0)}


def _classify(val: float, low: float, high: float) -> str:
    if val < low * 0.75:
        return "Low"
    if val < low:
        return "Slightly Low"
    if val > high * 1.25:
        return "High"
    if val > high:
        return "Slightly High"
    return "Optimal"


def analyze_fertilizer(payload: Dict) -> Dict:
    crop_key = str(payload["crop_name"]).strip().lower()
    target = CROP_TARGETS.get(crop_key, DEFAULT_TARGET)
    n = float(payload["nitrogen"])
    p = float(payload["phosphorus"])
    k = float(payload["potassium"])
    ph = float(payload["soil_ph"])
    prefer_organic = bool(payload.get("prefer_organic", False))
    stage = str(payload.get("growth_stage", "Vegetative"))

    n_status = _classify(n, *target["N"])
    p_status = _classify(p, *target["P"])
    k_status = _classify(k, *target["K"])
    ph_status = _classify(ph, *target["ph"])

    deficiencies: List[str] = []
    options: List[Dict] = []

    if n_status in ("Low", "Slightly Low"):
        deficiencies.append("Nitrogen (N): Lower levels may cause yellowing of older leaves and slowed vegetative growth.")
        options.append({
            "nutrient": "Nitrogen (N)",
            "priority": "High" if n_status == "Low" else "Moderate",
            "organic_options": ["Well-decomposed compost", "Vermicompost", "Legume green manure / cover crop", "Neem cake"],
            "mineral_options": [] if prefer_organic else ["Split-applied urea or ammonium sulfate (label-guided)", "Calcium ammonium nitrate"],
            "consideration": "Apply in split stages aligned with crop demand rather than a single heavy pass to reduce leaching and disease pressure.",
        })

    if p_status in ("Low", "Slightly Low"):
        deficiencies.append("Phosphorus (P): Low P can restrict root expansion, delay flowering, and cause purplish tint on lower leaves.")
        options.append({
            "nutrient": "Phosphorus (P)",
            "priority": "High" if p_status == "Low" else "Moderate",
            "organic_options": ["Bone meal", "Rock phosphate (best in slightly acidic soil)", "Phosphate-solubilizing biofertilizers (PSB)"],
            "mineral_options": [] if prefer_organic else ["Single superphosphate (SSP)", "DAP (only after soil-test check)"],
            "consideration": "Incorporate near the root zone prior to or at planting because phosphorus moves slowly in soil.",
        })

    if k_status in ("Low", "Slightly Low"):
        deficiencies.append("Potassium (K): Low K may show as yellowing/scorching along leaf margins and weaker stems or fruit fill.")
        options.append({
            "nutrient": "Potassium (K)",
            "priority": "High" if k_status == "Low" else "Moderate",
            "organic_options": ["Wood ash (use cautiously on alkaline soils)", "Potassium sulfate (OMRI-listed grades)", "Banana-peel or kelp compost extracts"],
            "mineral_options": [] if prefer_organic else ["Muriate of potash (MOP)", "Sulfate of potash (SOP, preferred for chloride-sensitive crops)"],
            "consideration": "Critical during flowering, fruiting, tuber bulking, and stress tolerance.",
        })

    if ph_status in ("Low", "Slightly Low"):
        deficiencies.append(f"Soil pH ({ph}) is below the ideal band ({target['ph'][0]}–{target['ph'][1]}), which can limit phosphorus and calcium availability.")
        options.append({
            "nutrient": "Soil pH Adjustment (Acidic)",
            "priority": "High",
            "organic_options": ["Agricultural calcitic or dolomitic lime (based on buffer pH lab test)"],
            "mineral_options": [],
            "consideration": "Never estimate lime rates without a certified soil buffer-pH test.",
        })
    elif ph_status in ("High", "Slightly High"):
        deficiencies.append(f"Soil pH ({ph}) is above the ideal band ({target['ph'][0]}–{target['ph'][1]}), risking micronutrient lock-up (iron, zinc).")
        options.append({
            "nutrient": "Soil pH Management (Alkaline)",
            "priority": "Moderate",
            "organic_options": ["Elemental sulfur (lab-verified)", "Aged compost and organic mulches", "Acidifying cover-crop residues"],
            "mineral_options": [],
            "consideration": "Changes to alkaline soil pH occur gradually over multiple seasons.",
        })

    if not deficiencies:
        deficiencies.append("Entered N, P, K, and pH levels fall within the typical target envelope for this crop.")

    soil_improvements = [
        "Build soil organic matter with compost and reduced tillage to boost moisture and nutrient buffering.",
        "Rotate heavy feeders with nitrogen-fixing legumes where suitable.",
        f"During the {stage} stage, align irrigation with nutrient uptake so salts do not accumulate at the surface.",
        "Confirm micronutrients (Zinc, Boron, Iron, Calcium) with a laboratory soil test before adding specialty blends.",
    ]

    return {
        "crop_name": payload["crop_name"],
        "growth_stage": stage,
        "nutrient_analysis": {
            "nitrogen": {"value": n, "target_range": target["N"], "status": n_status},
            "phosphorus": {"value": p, "target_range": target["P"], "status": p_status},
            "potassium": {"value": k, "target_range": target["K"], "status": k_status},
            "soil_ph": {"value": ph, "target_range": target["ph"], "status": ph_status},
        },
        "possible_deficiencies": deficiencies,
        "fertilizer_options": options,
        "soil_improvement_suggestions": soil_improvements,
        "safety_notice": (
            "AgriWise AI does not generate prescriptive chemical dosage rates. "
            "Always follow certified laboratory soil-test recommendations, manufacturer labels, "
            "and local agricultural extension regulations before applying fertilizers."
        ),
    }
