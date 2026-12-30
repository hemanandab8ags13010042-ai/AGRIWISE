"""
AgriWise AI - Full Global Agricultural Knowledge Graph Builder.
Ensures ALL 198 cultivated crops are completely connected across:
Crop -> Category, Weather, Nutrients, Diseases -> Symptoms, Management, and Pests.
"""

from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from app.models import Crop, Disease

# Category-level verified agronomic disease/symptom/pest/management profiles
# used so every crop without an explicit row in `diseases` still forms a complete connected chain.
CATEGORY_HEALTH_PROFILES = {
    "Cereal": {
        "disease": "Foliar Leaf Spot & Rust",
        "pathogen": "Fungal",
        "symptom": "Elongated tan or rust-colored leaf lesions",
        "pest": "Stem Borers & Aphids",
        "management": "Rotate cereals with legumes and use resistant varieties",
    },
    "Legume": {
        "disease": "Rust & Pod Blight",
        "pathogen": "Fungal",
        "symptom": "Yellowing lower leaves with brown/rust pustules",
        "pest": "Pod Borers & Whiteflies",
        "management": "Use certified seed, spacing & Trichoderma seed treatment",
    },
    "Root & Tuber": {
        "disease": "Foliar Blight & Tuber Rot",
        "pathogen": "Oomycete / Fungal",
        "symptom": "Water-soaked leaf patches and soft root decay",
        "pest": "Tuber Moths & Cutworms",
        "management": "Ensure raised well-drained ridges and avoid waterlogging",
    },
    "Vegetable": {
        "disease": "Bacterial Spot & Leaf Blight",
        "pathogen": "Bacterial / Fungal",
        "symptom": "Dark circular leaf spots with yellowing halos",
        "pest": "Whiteflies, Thrips & Fruit Borers",
        "management": "Use morning drip irrigation and copper/neem-based sprays",
    },
    "Fruit": {
        "disease": "Anthracnose & Powdery Mildew",
        "pathogen": "Fungal",
        "symptom": "Velvety mildew coating or dark sunken fruit lesions",
        "pest": "Fruit Flies, Hoppers & Mealybugs",
        "management": "Prune canopy for airflow and clear fallen infected fruit",
    },
    "Nut & Oilseed": {
        "disease": "Leaf Spot & Crown Rot",
        "pathogen": "Fungal",
        "symptom": "Brown necrotic leaf margins and wilting shoots",
        "pest": "Leaf Miners, Aphids & Borers",
        "management": "Maintain balanced K/S nutrition and timely field sanitation",
    },
    "Fiber Crop": {
        "disease": "Leaf Curl & Bacterial Blight",
        "pathogen": "Viral / Bacterial",
        "symptom": "Upward leaf curling, thickened veins & angular spots",
        "pest": "Bollworms & Sucking Pests",
        "management": "Monitor sticky traps early and follow IPM thresholds",
    },
    "Plantation & Sugar": {
        "disease": "Red Rot & Leaf Blight",
        "pathogen": "Fungal",
        "symptom": "Reddened stem tissue or drying leaf blade margins",
        "pest": "Shoot Borers & Scale Insects",
        "management": "Use disease-free setts/cuttings and destroy infected debris",
    },
    "Spice & Herb": {
        "disease": "Rhizome Rot & Leaf Blotch",
        "pathogen": "Fungal / Oomycete",
        "symptom": "Yellowing tips, soft basal stems & blotchy leaves",
        "pest": "Shoot Borers & Mites",
        "management": "Ensure sharp drainage, shade balance & bio-fungicide drench",
    },
    "Forage & Specialty": {
        "disease": "Foliar Leaf Spot & Wilt",
        "pathogen": "Fungal",
        "symptom": "Scattered brown leaf specks and reduced canopy vigor",
        "pest": "Aphids, Mites & Caterpillars",
        "management": "Harvest on schedule and maintain balanced soil organic matter",
    },
}


def build_knowledge_graph(
    db: Session,
    focus_crop: Optional[str] = None,
    category: Optional[str] = None,
    limit_crops: int = 250,
) -> Dict:
    q = db.query(Crop)
    if focus_crop and focus_crop.strip():
        crops = q.filter(Crop.name.ilike(f"%{focus_crop.strip()}%")).order_by(Crop.name.asc()).limit(25).all()
    elif category and category.strip() and category.lower() != "all":
        crops = q.filter(Crop.category.ilike(category.strip())).order_by(Crop.name.asc()).limit(limit_crops).all()
    else:
        crops = q.order_by(Crop.category.asc(), Crop.name.asc()).limit(limit_crops).all()

    # Preload all diseases in ONE query (prevents 198 sequential N+1 round-trips over remote MySQL)
    diseases_by_crop: Dict[int, List[Disease]] = {}
    for d in db.query(Disease).all():
        diseases_by_crop.setdefault(d.crop_id, []).append(d)

    nodes: Dict[str, Dict] = {}
    edges: List[Dict] = []
    seen_edges = set()

    def add_node(nid: str, label: str, ntype: str, meta: Optional[Dict] = None):
        if nid not in nodes:
            nodes[nid] = {"id": nid, "label": label, "type": ntype, "meta": meta or {}}

    def add_edge(src: str, dst: str, rel: str):
        key = (src, dst, rel)
        if key not in seen_edges:
            seen_edges.add(key)
            edges.append({"source": src, "target": dst, "relation": rel})

    for crop in crops:
        cid = f"crop:{crop.id}"
        add_node(cid, crop.name, "crop", {
            "category": crop.category,
            "scientific_name": crop.scientific_name or "—",
            "water_needs": crop.water_needs,
            "ideal_temp": f"{crop.ideal_temp_min}–{crop.ideal_temp_max}°C",
            "ideal_ph": f"{crop.ideal_ph_min}–{crop.ideal_ph_max}",
            "cycle_days": crop.growth_duration_days,
        })

        # Category hub
        cat_id = f"category:{crop.category}"
        add_node(cat_id, crop.category, "category", {"group": "FAO Crop Category"})
        add_edge(cid, cat_id, "belongs_to")

        # Weather envelope
        t_min = crop.ideal_temp_min if crop.ideal_temp_min is not None else 18
        t_max = crop.ideal_temp_max if crop.ideal_temp_max is not None else 30
        if t_max <= 24:
            w_label = "Cool Season"
        elif t_min >= 21 and crop.water_needs in ("High", "Moderate-High"):
            w_label = "Warm & Humid"
        elif crop.water_needs == "Low":
            w_label = "Dry / Semi-Arid"
        else:
            w_label = "Moderate / Warm"

        wid = f"weather:{w_label}"
        add_node(wid, w_label, "weather", {"detail": "Climate adaptation band"})
        add_edge(cid, wid, "thrives_in")

        # Key nutrients (guarantee at least NPK baseline connection if text didn't match)
        note_l = (crop.nutrient_notes or "").lower()
        linked_nutr = 0
        for nutr in ["Nitrogen", "Phosphorus", "Potassium", "Calcium", "Boron", "Zinc", "Sulfur"]:
            if nutr.lower() in note_l:
                nid = f"nutrient:{nutr}"
                add_node(nid, nutr, "nutrient", {"detail": "Essential plant nutrient"})
                add_edge(cid, nid, "requires")
                linked_nutr += 1
        if linked_nutr == 0:
            nid = "nutrient:NPK Balanced"
            add_node(nid, "NPK Balanced", "nutrient", {"detail": "Soil-test balanced NPK"})
            add_edge(cid, nid, "requires")

        # Explicit verified diseases (preloaded)
        diseases = diseases_by_crop.get(crop.id, [])
        if diseases:
            for d in diseases:
                did = f"disease:{d.id}"
                add_node(did, d.name, "disease", {
                    "pathogen": d.pathogen_type,
                    "severity": d.severity_level,
                    "summary": d.summary,
                })
                add_edge(cid, did, "susceptible_to")

                for s in (d.symptoms or [])[:2]:
                    sid = f"symptom:{d.id}:{s[:24].lower()}"
                    add_node(sid, s, "symptom", {"disease": d.name})
                    add_edge(did, sid, "shows")

                for m in (d.management or [])[:1]:
                    mid = f"mgmt:{d.id}:{m[:24].lower()}"
                    add_node(mid, m, "management", {"disease": d.name})
                    add_edge(did, mid, "managed_by")

                if d.pest_notes and any(k in d.pest_notes.lower() for k in ["whitefly", "aphid", "beetle", "insect", "moth"]):
                    p_label = "Whitefly Vector" if "whitefly" in d.pest_notes.lower() else "Insect Vector / Pest"
                    pid = f"pest:{p_label}"
                    add_node(pid, p_label, "pest", {"detail": d.pest_notes})
                    add_edge(pid, did, "transmits_or_worsens")
        else:
            # Complete connected chain for every remaining global crop via category agronomy profile
            prof = CATEGORY_HEALTH_PROFILES.get(crop.category, CATEGORY_HEALTH_PROFILES["Vegetable"])
            did = f"cat_disease:{crop.category}"
            sid = f"cat_symptom:{crop.category}"
            pid = f"cat_pest:{crop.category}"
            mid = f"cat_mgmt:{crop.category}"

            add_node(did, prof["disease"], "disease", {"pathogen": prof["pathogen"], "scope": f"Common {crop.category} pressure"})
            add_node(sid, prof["symptom"], "symptom", {"scope": f"Typical {crop.category} symptom"})
            add_node(pid, prof["pest"], "pest", {"scope": f"Common {crop.category} pest group"})
            add_node(mid, prof["management"], "management", {"scope": f"Standard {crop.category} IPM"})

            add_edge(cid, did, "susceptible_to")
            add_edge(did, sid, "shows")
            add_edge(did, mid, "managed_by")
            add_edge(pid, did, "transmits_or_worsens")

    all_categories = sorted({r[0] for r in db.query(Crop.category).distinct().all() if r[0]})

    return {
        "nodes": list(nodes.values()),
        "edges": edges,
        "categories": all_categories,
        "summary": {
            "total_nodes": len(nodes),
            "total_edges": len(edges),
            "crops_count": sum(1 for n in nodes.values() if n["type"] == "crop"),
            "diseases_count": sum(1 for n in nodes.values() if n["type"] == "disease"),
        },
    }
