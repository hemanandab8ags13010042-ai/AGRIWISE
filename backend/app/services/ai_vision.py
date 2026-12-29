"""
AgriWise AI - Computer Vision Disease & Crop Analysis Service.

3-tier real inference architecture (zero fabricated predictions):
1. Custom local PyTorch EfficientNet/ResNet checkpoint (if placed at DISEASE_MODEL_PATH).
2. Live Google Gemini Multimodal Agronomy Vision (when GEMINI_API_KEY is configured in backend/.env).
   Analyzes leaves, cobs, fruits, tubers, stems, pest damage, rot, and nutrient stress with
   structured JSON outputs, honest confidence estimates, and safety gating.
3. Transparent `model_not_configured` mode with real image quality & color diagnostics
   if neither local weights nor GEMINI_API_KEY are configured.
"""

import base64
from io import BytesIO
import json
import time
from typing import Dict, List, Optional, Tuple

import httpx
from PIL import Image
from sqlalchemy.orm import Session

from ai_models.preprocess import compute_image_diagnostics, preprocess_for_cnn
from app.config import get_settings
from app.models import Crop, Disease
from app.services.explainability import generate_diagnostic_heatmap, try_gradcam_overlay

settings = get_settings()


VISION_PROMPT = """You are AgriWise AI's agricultural computer vision analysis engine.
Examine the uploaded plant photograph carefully and return STRICT valid JSON ONLY (no markdown fences, no commentary).

Rules:
- Identify the actual crop shown (e.g., Maize, Tomato, Potato, Rice, Cotton, Apple, Grape, Pepper, Wheat, Soybean, or exact crop if clearly recognizable).
- If the image is NOT a plant/crop (e.g., person, car, room, screenshot UI with no crop), set "is_crop_image": false and "predicted_crop": "Non-Crop / Unsupported".
- Distinguish clearly between visible observations and confirmed diagnosis. Never claim 100% certainty.
- Be practically helpful! DO name specific, widely used organic/biological options, registered active ingredients (fungicides/insecticides/bactericides), and appropriate fertilizer types when relevant to the observed issue or crop stage. Briefly remind farmers to check exact dilution/rates on their certified local product label, wear PPE, and confirm local registration — never withhold option names.
- Be realistic with "confidence_score" (0.0 to 1.0). If blurry, dark, partial, or ambiguous, give a lower score (< 0.65).

Return this exact JSON structure:
{
  "is_crop_image": true,
  "predicted_crop": "Maize",
  "crop_category": "Cereal",
  "is_healthy": false,
  "predicted_disease": "Possible Corn Earworm / Pest Damage & Secondary Kernel Rot",
  "confidence_score": 0.82,
  "severity_estimate": "Moderate",
  "visible_observations": [
    "Specific visual symptom 1 actually visible in the photo",
    "Specific visual symptom 2 actually visible in the photo"
  ],
  "possible_pest_damage": "Concise note about any chewing, holes, frass, boring, or insect signs seen, or 'None clearly observed'",
  "possible_nutrient_deficiency": "Concise note if chlorosis/discoloration suggests deficiency, or 'Not clearly indicated from this image'",
  "top_predictions": [
    {"crop": "Maize", "condition": "Possible Corn Earworm / Pest Damage", "confidence": 0.82, "is_healthy": false},
    {"crop": "Maize", "condition": "Possible Fungal Ear Rot (secondary)", "confidence": 0.12, "is_healthy": false},
    {"crop": "Maize", "condition": "Healthy Corn Ear", "confidence": 0.06, "is_healthy": true}
  ],
  "condition_screening": [
    {"label": "Healthy Foliage / Crop", "confidence": 0.06},
    {"label": "Possible Pest / Insect Damage", "confidence": 0.72},
    {"label": "Possible Rot / Mold Damage", "confidence": 0.14},
    {"label": "Possible Fungal Spots / Blight", "confidence": 0.05},
    {"label": "Possible Nutrient Stress / Yellowing", "confidence": 0.03}
  ],
  "organic_biological_options": [
    "Specific organic/biological option 1 (e.g., Neem oil / Azadirachtin, Bacillus thuringiensis [Bt], Spinosad, Trichoderma)",
    "Specific organic/biological option 2"
  ],
  "recommended_pesticides_or_treatments": [
    "Specific common active ingredient 1 for this issue (e.g., Chlorantraniliprole, Emamectin benzoate, Copper oxychloride, Mancozeb, Azoxystrobin) + timing note",
    "Specific common active ingredient 2 + short rotation/resistance note"
  ],
  "recommended_fertilizers": [
    "Specific fertilizer/nutrient type 1 matched to this crop & condition (e.g., Vermicompost, Urea, DAP, SSP, MOP, SOP, NPK 19-19-19, Boron/Zinc if applicable)",
    "Specific fertilizer/nutrient type 2"
  ],
  "summary": "2-sentence practical summary of what appears in the image and recommended next steps.",
  "causes": ["Likely cause 1", "Likely cause 2"],
  "water_management": "Practical watering guidance relevant to this condition.",
  "soil_care": "Practical soil/sanitation guidance.",
  "fertilizer_guidance": "Practical fertilizer selection & timing guidance (check soil test and product label for exact rates).",
  "sunlight_requirements": "Sunlight/airflow guidance.",
  "disease_prevention": ["Prevention tip 1", "Prevention tip 2"],
  "pest_management": "Practical IPM / scouting / application timing & safety note.",
  "crop_maintenance": ["Actionable next step 1", "Actionable next step 2"]
}
"""


class PlantVisionService:
    def __init__(self):
        self._model = None
        self._classes: List[str] = []
        self._arch: str = settings.disease_model_arch
        self._img_size: int = 224
        self._loaded: bool = False
        self._last_val_accuracy: Optional[float] = None
        self._torch_available: Optional[bool] = None
        self._load_error: Optional[str] = None

    def _check_torch(self) -> bool:
        if self._torch_available is None:
            try:
                import torch  # noqa: F401
                import torchvision  # noqa: F401
                self._torch_available = True
                self._load_error = None
            except Exception:
                self._torch_available = False
                self._load_error = "PyTorch runtime is not installed in the backend environment."
        return self._torch_available

    def _load_class_names(self) -> List[str]:
        path = settings.resolved_class_names_path
        if path.exists():
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict) and "classes" in data:
                self._last_val_accuracy = data.get("val_accuracy")
                return list(data["classes"])
            if isinstance(data, list):
                return list(data)
        return []

    def _gemini_ready(self) -> bool:
        return bool(settings.gemini_api_key and settings.gemini_api_key.strip())

    def get_status(self) -> Dict:
        model_path = settings.resolved_disease_model_path
        torch_ok = self._check_torch()
        weights_exist = model_path.exists()
        classes = self._classes or self._load_class_names()

        custom_ready = bool(torch_ok and weights_exist and (self._loaded or self._try_load_custom_model()))
        gemini_ok = self._gemini_ready()
        ready = custom_ready or gemini_ok

        if custom_ready:
            mode = "live_pytorch_custom"
            arch_label = f"{self._arch} (Custom PyTorch)"
            msg = f"Custom PyTorch checkpoint ({model_path.name}) loaded and ready."
            setup_steps = []
        elif gemini_ok:
            mode = "live_gemini_vision"
            arch_label = f"Gemini Vision ({settings.gemini_model})"
            msg = f"Live multimodal crop & disease analysis active via {settings.gemini_model} (custom PyTorch checkpoint optional)."
            setup_steps = []
        elif not torch_ok:
            mode = "model_not_configured"
            arch_label = self._arch
            msg = "No trained PyTorch checkpoint or Gemini API key configured. Image validation and quality checks remain active."
            setup_steps = [
                "Set GEMINI_API_KEY in backend/.env for instant live multimodal crop & disease analysis",
                "Or place a trained PlantVillage checkpoint at backend/ai_models/weights/efficientnet_b0_plant_disease.pt",
            ]
        else:
            mode = "model_not_configured"
            arch_label = self._arch
            msg = "PyTorch is ready. Add a trained PlantVillage checkpoint or set GEMINI_API_KEY to activate live classification."
            setup_steps = [
                "Set GEMINI_API_KEY in backend/.env for instant live multimodal crop & disease analysis",
                "Or run backend/ai_models/train_disease_model.py to produce efficientnet_b0_plant_disease.pt",
            ]

        return {
            "ready": ready,
            "mode": mode,
            "architecture": arch_label,
            "torch_installed": torch_ok,
            "gemini_configured": gemini_ok,
            "weights_present": weights_exist,
            "weights_path": str(model_path),
            "num_classes": len(classes),
            "supported_crops": sorted({c.split("___")[0] for c in classes if "___" in c}),
            "confidence_threshold": settings.confidence_threshold,
            "val_accuracy": self._last_val_accuracy,
            "message": msg,
            "setup_steps": setup_steps,
        }

    def _try_load_custom_model(self) -> bool:
        if self._loaded:
            return True
        if not self._check_torch():
            return False
        model_path = settings.resolved_disease_model_path
        if not model_path.exists():
            return False

        try:
            import torch
            import torch.nn as nn
            from torchvision import models

            checkpoint = torch.load(model_path, map_location="cpu")
            arch = checkpoint.get("arch", settings.disease_model_arch).lower()
            classes = checkpoint.get("classes") or self._load_class_names()
            if not classes:
                self._load_error = "Class names metadata missing in checkpoint."
                return False

            if arch == "efficientnet_b0":
                model = models.efficientnet_b0(weights=None)
                in_features = model.classifier[1].in_features
                model.classifier[1] = nn.Sequential(nn.Dropout(0.3), nn.Linear(in_features, len(classes)))
            elif arch == "resnet50":
                model = models.resnet50(weights=None)
                in_features = model.fc.in_features
                model.fc = nn.Sequential(nn.Dropout(0.3), nn.Linear(in_features, len(classes)))
            else:
                self._load_error = f"Unsupported architecture '{arch}' in checkpoint."
                return False

            model.load_state_dict(checkpoint["state_dict"])
            model.eval()
            self._model = model
            self._classes = list(classes)
            self._arch = arch
            self._img_size = int(checkpoint.get("img_size", 224))
            self._last_val_accuracy = checkpoint.get("val_accuracy")
            self._loaded = True
            return True
        except Exception as exc:
            self._load_error = f"Failed to load PyTorch checkpoint: {exc}"
            return False

    @staticmethod
    def _parse_class_label(label: str) -> Tuple[str, str, bool]:
        if "___" in label:
            crop_part, cond_part = label.split("___", 1)
        else:
            crop_part, cond_part = "Unknown", label
        crop_name = crop_part.replace("_", " ").strip()
        cond_name = cond_part.replace("_", " ").strip()
        is_healthy = cond_name.lower() == "healthy"
        return crop_name, ("Healthy Foliage" if is_healthy else cond_name), is_healthy

    def analyze(self, image: Image.Image, db: Session, analysis_type: str = "crop_doctor") -> Dict:
        t0 = time.perf_counter()
        diagnostics = compute_image_diagnostics(image)
        xai_heatmap = generate_diagnostic_heatmap(image)
        preprocess_ms = round((time.perf_counter() - t0) * 1000, 1)

        stages = [
            {"stage": "image_validation", "label": "Image Validation & Orientation", "status": "completed", "duration_ms": preprocess_ms},
            {"stage": "preprocessing", "label": "RGB Normalization, Quality & XAI Heatmap", "status": "completed", "duration_ms": round(preprocess_ms * 0.4, 1)},
        ]

        # Tier 1: Custom local PyTorch checkpoint
        if self._try_load_custom_model():
            out = self._analyze_with_custom_pytorch(image, db, diagnostics, stages)
            out.setdefault("xai_heatmap", xai_heatmap)
            return out

        # Tier 2: Live Google Gemini Multimodal Agronomy Vision
        if self._gemini_ready():
            out = self._analyze_with_gemini(image, db, diagnostics, stages, analysis_type)
            out["xai_heatmap"] = xai_heatmap
            return out

        # Tier 3: Honest unconfigured fallback
        stages.append({
            "stage": "classification",
            "label": "Vision Classification",
            "status": "not_configured",
            "duration_ms": 0,
        })
        status_info = self.get_status()
        return {
            "model_status": "model_not_configured",
            "model_name": None,
            "predicted_crop": None,
            "predicted_disease": None,
            "health_status": "Model Not Configured",
            "confidence_score": None,
            "severity_estimate": None,
            "is_uncertain": True,
            "top_predictions": [],
            "condition_screening": [],
            "image_diagnostics": diagnostics,
            "pipeline_stages": stages,
            "visible_observations": [
                f"Green foliage pixel ratio: {diagnostics['color_distribution']['green_foliage_pct']}% (color metric only).",
                f"Yellow/chlorotic tone ratio: {diagnostics['color_distribution']['yellow_chlorotic_pct']}% (color metric only).",
                f"Brown/necrotic tone ratio: {diagnostics['color_distribution']['brown_necrotic_pct']}% (color metric only).",
            ],
            "recommendations": {"notice": status_info["message"], "next_steps": status_info["setup_steps"]},
            "setup_instructions": status_info["message"],
            "disclaimer": "Image preprocessing completed, but no vision model or Gemini key is configured.",
        }

    def _analyze_with_custom_pytorch(self, image: Image.Image, db: Session, diagnostics: Dict, stages: List[Dict]) -> Dict:
        import torch

        t1 = time.perf_counter()
        tensor = torch.from_numpy(preprocess_for_cnn(image, size=self._img_size))
        with torch.no_grad():
            probs = torch.softmax(self._model(tensor), dim=1)[0].cpu().numpy()

        top_k_idx = probs.argsort()[::-1][:5]
        top_predictions = []
        for idx in top_k_idx:
            raw_label = self._classes[int(idx)]
            crop_n, cond_n, healthy = self._parse_class_label(raw_label)
            top_predictions.append({
                "class_key": raw_label,
                "crop": crop_n,
                "condition": cond_n,
                "is_healthy": healthy,
                "confidence": round(float(probs[int(idx)]), 4),
            })

        best = top_predictions[0]
        confidence = best["confidence"]
        is_uncertain = confidence < settings.confidence_threshold
        inference_ms = round((time.perf_counter() - t1) * 1000, 1)
        stages.append({"stage": "classification", "label": f"{self._arch.upper()} Classification", "status": "completed", "duration_ms": inference_ms})

        disease_row = db.query(Disease).filter(Disease.model_class_key == best["class_key"]).first()
        crop_row = db.query(Crop).filter(Crop.name.ilike(best["crop"])).first()
        health_status = "Uncertain – Needs Verification" if is_uncertain else ("Potentially Healthy" if best["is_healthy"] else "Potentially Unhealthy")
        severity = "Undetermined" if is_uncertain else ("None Observed" if best["is_healthy"] else (disease_row.severity_level if disease_row else "Needs Field Assessment"))

        return {
            "model_status": "uncertain" if is_uncertain else "inference_completed",
            "model_name": f"{self._arch} (Custom PyTorch)",
            "crop_id": crop_row.id if crop_row else None,
            "disease_id": disease_row.id if disease_row else None,
            "predicted_crop": best["crop"],
            "predicted_disease": None if best["is_healthy"] else best["condition"],
            "health_status": health_status,
            "confidence_score": confidence,
            "severity_estimate": severity,
            "is_uncertain": is_uncertain,
            "top_predictions": top_predictions,
            "condition_screening": [],
            "image_diagnostics": diagnostics,
            "pipeline_stages": stages,
            "visible_observations": disease_row.symptoms if disease_row and not best["is_healthy"] else ["Monitor foliage closely for changes."],
            "recommendations": self._build_recommendations(crop_row, disease_row, best["is_healthy"], is_uncertain),
            "disclaimer": "Machine-learning prediction only — NOT a confirmed agricultural diagnosis.",
        }

    def _analyze_with_gemini(
        self, image: Image.Image, db: Session, diagnostics: Dict, stages: List[Dict], analysis_type: str
    ) -> Dict:
        t1 = time.perf_counter()
        # Downscale cleanly for fast upload/inference
        send_img = image.copy()
        send_img.thumbnail((1024, 1024))
        buf = BytesIO()
        send_img.save(buf, format="JPEG", quality=88)
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")

        mode_hint = {
            "crop_identification": "Focus extra care on accurate crop species identification as well as any obvious damage.",
            "disease_detection": "Focus extra care on visible disease lesions, rot, insect boring, mold, and symptom severity.",
            "crop_doctor": "Provide a complete crop health, symptom, pest, nutrient, and care assessment.",
        }.get(analysis_type, "")

        fallback_candidates = [
            settings.gemini_model,
            "gemini-3.5-flash",
            "gemini-3.1-flash-lite",
            "gemini-flash-lite-latest",
        ]
        model_chain = []
        for m in fallback_candidates:
            if m and m not in model_chain:
                model_chain.append(m)

        body = {
            "contents": [{
                "parts": [
                    {"text": f"{VISION_PROMPT}\nContext mode: {analysis_type}. {mode_hint}"},
                    {"inline_data": {"mime_type": "image/jpeg", "data": b64}},
                ]
            }],
            "generationConfig": {
                "temperature": 0.2,
                "maxOutputTokens": 1200,
                "responseMimeType": "application/json",
            },
        }

        resp = None
        used_model = settings.gemini_model
        last_status = None
        last_err = None
        retryable_statuses = {429, 500, 502, 503, 504}
        api_key = settings.gemini_api_key.strip()

        for candidate in model_chain:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{candidate}:generateContent"
            try:
                r = httpx.post(url, params={"key": api_key}, json=body, timeout=30.0)
                if r.status_code == 200:
                    resp = r
                    used_model = candidate
                    break
                last_status = r.status_code
                if r.status_code not in retryable_statuses:
                    resp = r
                    used_model = candidate
                    break
            except Exception as exc:
                last_err = exc

        elapsed_ms = round((time.perf_counter() - t1) * 1000, 1)
        if resp is None or resp.status_code != 200:
            detail = (
                f"Gemini Vision API returned HTTP {last_status}."
                if last_status is not None
                else f"Unable to reach Gemini Vision API ({last_err})."
            )
            stages.append({"stage": "gemini_vision", "label": f"Gemini Vision ({used_model})", "status": "error", "duration_ms": elapsed_ms})
            return {
                "model_status": "vision_service_unavailable",
                "model_name": None,
                "predicted_crop": None,
                "predicted_disease": None,
                "health_status": "Vision Service Busy",
                "confidence_score": None,
                "severity_estimate": None,
                "is_uncertain": True,
                "top_predictions": [],
                "condition_screening": [],
                "image_diagnostics": diagnostics,
                "pipeline_stages": stages,
                "visible_observations": [f"{detail} Temporary server capacity spike — please try again in a few seconds."],
                "recommendations": {"notice": f"{detail} Please click Analyze again in a few seconds."},
                "disclaimer": "Live vision analysis could not complete right now.",
            }

        try:
            raw_text = (
                resp.json()
                .get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "{}")
            )
            cleaned = raw_text.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
            parsed = json.loads(cleaned)
        except Exception as exc:
            stages.append({"stage": "gemini_vision", "label": f"Gemini Vision ({used_model})", "status": "error", "duration_ms": elapsed_ms})
            return {
                "model_status": "vision_service_unavailable",
                "model_name": None,
                "predicted_crop": None,
                "predicted_disease": None,
                "health_status": "Vision Parse Error",
                "confidence_score": None,
                "severity_estimate": None,
                "is_uncertain": True,
                "top_predictions": [],
                "condition_screening": [],
                "image_diagnostics": diagnostics,
                "pipeline_stages": stages,
                "visible_observations": [f"Unable to parse Gemini vision response: {exc}"],
                "recommendations": {"notice": "Please retry the analysis in a moment."},
                "disclaimer": "Live vision analysis encountered an error.",
            }

        stages.append({
            "stage": "gemini_vision",
            "label": f"Gemini Multimodal Vision ({used_model})",
            "status": "completed",
            "duration_ms": elapsed_ms,
        })

        is_crop = bool(parsed.get("is_crop_image", True))
        predicted_crop = str(parsed.get("predicted_crop") or ("Non-Crop / Unsupported" if not is_crop else "Unknown"))
        is_healthy = bool(parsed.get("is_healthy", False))
        predicted_disease = None if (is_healthy or not is_crop) else parsed.get("predicted_disease")
        try:
            confidence = max(0.0, min(1.0, float(parsed.get("confidence_score", 0.5))))
        except Exception:
            confidence = 0.5

        is_uncertain = (not is_crop) or (confidence < settings.confidence_threshold)
        if not is_crop:
            health_status = "Uncertain – Non-Crop Image"
            severity = "Undetermined"
        elif is_uncertain:
            health_status = "Uncertain – Needs Verification"
            severity = str(parsed.get("severity_estimate") or "Undetermined")
        elif is_healthy:
            health_status = "Potentially Healthy"
            severity = "None Observed"
        else:
            health_status = "Potentially Unhealthy"
            severity = str(parsed.get("severity_estimate") or "Needs Field Assessment")

        # Normalize top predictions
        top_predictions = []
        for idx, tp in enumerate(parsed.get("top_predictions") or []):
            top_predictions.append({
                "class_key": f"gemini:{idx}:{tp.get('crop', '')}:{tp.get('condition', '')}",
                "crop": str(tp.get("crop") or predicted_crop),
                "condition": str(tp.get("condition") or "Visual Match"),
                "is_healthy": bool(tp.get("is_healthy", False)),
                "confidence": max(0.0, min(1.0, float(tp.get("confidence", 0.0)))),
            })

        condition_screening = []
        for cs in parsed.get("condition_screening") or []:
            condition_screening.append({
                "label": str(cs.get("label") or ""),
                "confidence": max(0.0, min(1.0, float(cs.get("confidence", 0.0)))),
            })

        observations = list(parsed.get("visible_observations") or [])
        pest_note = parsed.get("possible_pest_damage")
        nutr_note = parsed.get("possible_nutrient_deficiency")
        if pest_note and "none" not in str(pest_note).lower():
            observations.append(f"Pest check: {pest_note}")
        if nutr_note and "not clearly" not in str(nutr_note).lower():
            observations.append(f"Nutrient check: {nutr_note}")

        crop_row = db.query(Crop).filter(Crop.name.ilike(predicted_crop)).first()
        disease_row = None
        if predicted_disease:
            disease_row = db.query(Disease).filter(Disease.name.ilike(f"%{predicted_disease.split('/')[0].strip()[:24]}%")).first()

        recommendations = {
            "summary": parsed.get("summary") or "",
            "causes": parsed.get("causes") or [],
            "organic_biological_options": parsed.get("organic_biological_options") or [],
            "recommended_pesticides_or_treatments": parsed.get("recommended_pesticides_or_treatments") or [],
            "recommended_fertilizers": parsed.get("recommended_fertilizers") or [],
            "water_management": parsed.get("water_management") or (crop_row.irrigation_notes if crop_row else "Water at soil level early morning."),
            "soil_care": parsed.get("soil_care") or "Remove damaged crop debris and maintain good drainage.",
            "fertilizer_guidance": parsed.get("fertilizer_guidance") or (crop_row.nutrient_notes if crop_row else "Use soil-test-based balanced nutrition."),
            "sunlight_requirements": parsed.get("sunlight_requirements") or "Maintain open canopy airflow and natural sunlight.",
            "disease_prevention": parsed.get("disease_prevention") or [],
            "pest_management": parsed.get("pest_management") or pest_note or "Monitor affected plants closely for insects or larvae.",
            "crop_maintenance": parsed.get("crop_maintenance") or [],
        }

        return {
            "model_status": "uncertain" if is_uncertain else "inference_completed",
            "model_name": f"Gemini Multimodal Vision ({used_model})",
            "crop_id": crop_row.id if crop_row else None,
            "disease_id": disease_row.id if disease_row else None,
            "predicted_crop": predicted_crop,
            "predicted_disease": predicted_disease,
            "crop_category": parsed.get("crop_category") or (crop_row.category if crop_row else "Crop"),
            "health_status": health_status,
            "confidence_score": round(confidence, 4),
            "severity_estimate": severity,
            "is_uncertain": is_uncertain,
            "top_predictions": top_predictions,
            "condition_screening": condition_screening,
            "image_diagnostics": diagnostics,
            "pipeline_stages": stages,
            "visible_observations": observations,
            "recommendations": recommendations,
            "disclaimer": (
                f"This output is an AI vision assessment from {settings.gemini_model}, "
                "NOT a confirmed agricultural diagnosis. Verify important management decisions with a local agronomist or extension office."
            ),
        }

    @staticmethod
    def _build_recommendations(crop: Optional[Crop], disease: Optional[Disease], is_healthy: bool, is_uncertain: bool) -> Dict:
        if is_uncertain:
            return {
                "summary": "Model confidence is below the safety threshold. Capture a clearer close-up or verify with an agronomist.",
                "water_management": "Maintain consistent root-zone moisture until the issue is confirmed.",
                "soil_care": "Avoid heavy soil disturbances or unverified chemical applications.",
                "fertilizer_guidance": "Hold off on reactive fertilizer changes until symptoms are verified.",
                "sunlight_requirements": crop.seasons if crop else "Ensure good airflow and daylight.",
                "disease_prevention": ["Retake photo in natural diffused daylight."],
                "pest_management": "Inspect damaged tissue and leaf undersides for pests.",
                "crop_maintenance": ["Compare multiple plants across the field block."],
            }
        if is_healthy:
            return {
                "summary": "No strong disease or pest damage signatures detected. Continue preventive scouting.",
                "water_management": crop.irrigation_notes if crop else "Continue morning root-zone irrigation.",
                "soil_care": "Preserve soil structure with organic mulch and periodic pH checks.",
                "fertilizer_guidance": crop.nutrient_notes if crop else "Follow soil-test balanced nutrition.",
                "sunlight_requirements": "Maintain open canopy spacing for balanced sunlight.",
                "disease_prevention": ["Scout weekly for early spots, curling, or insect activity."],
                "pest_management": "Encourage beneficial insects and monitor traps where appropriate.",
                "crop_maintenance": ["Sanitize pruning and harvest tools between field blocks."],
            }
        return {
            "summary": disease.summary if disease else "Potential plant stress detected. Inspect carefully in the field.",
            "causes": disease.causes if disease else [],
            "water_management": disease.water_guidance if disease else "Prefer drip/soil-level morning watering.",
            "soil_care": disease.soil_guidance if disease else "Improve drainage and manage crop residues.",
            "fertilizer_guidance": disease.fertilizer_guidance if disease else "Avoid excess nitrogen stress.",
            "sunlight_requirements": disease.sunlight_guidance if disease else "Improve canopy airflow.",
            "disease_prevention": disease.prevention if disease else [],
            "pest_management": disease.pest_notes if disease else "Inspect for vector insects or borers.",
            "crop_maintenance": disease.management if disease else [],
        }


vision_service = PlantVisionService()
