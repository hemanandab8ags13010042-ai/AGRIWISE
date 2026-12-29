"""
AgriWise AI - Intelligent Farming Assistant (Gemini Multimodal + Verified KB Grounding).

Reads GEMINI_API_KEY exclusively from backend environment variables.
When GEMINI_API_KEY is not configured, clearly returns status="api_not_configured" and
provides verified local knowledge-base matches (never pretending to be a live LLM).
"""

import base64
from typing import Dict, List, Optional
import httpx
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import Crop, Disease

settings = get_settings()

SYSTEM_PROMPT = (
    "You are AgriWise Assistant, an expert, practical agronomic AI advisor helping real farmers. "
    "Always give clear, actionable, specific guidance rather than vague refusals. "
    "When a farmer asks which pesticide, fungicide, insecticide, or fertilizer to use — or describes "
    "a pest, disease, or nutrient deficiency — ALWAYS name specific, widely recognized options organized cleanly into: "
    "1) Organic & Biological Options (e.g., Neem oil/Azadirachtin, Bacillus thuringiensis [Bt], Spinosad, Trichoderma, "
    "Pseudomonas fluorescens, Vermicompost, Neem cake, Bone meal, Sulfur, Potassium bicarbonate). "
    "2) Common Conventional Active Ingredients / Mineral Fertilizers (e.g., Copper hydroxide/oxychloride, Mancozeb, "
    "Azoxystrobin, Chlorothalonil for appropriate fungal/bacterial diseases; Emamectin benzoate, Chlorantraniliprole, "
    "or Imidacloprid where appropriate for specific insect pests/vectors; Urea, Ammonium sulfate, CAN, SSP, DAP, MOP, "
    "SOP, or water-soluble NPK blends like 19-19-19 / 13-0-45 / 0-52-34 matched to crop stage and deficiency). "
    "3) Application Timing & Tips (e.g., spray early morning/evening, target undersides of leaves, split nitrogen doses, "
    "avoid spraying bees during bloom, rotate modes of action to prevent resistance). "
    "4) Brief Safety Note (do NOT withhold product/active-ingredient names; simply remind the farmer briefly to "
    "follow the exact dilution/rate printed on their local product label, wear PPE, observe the pre-harvest interval, "
    "and confirm local registration and soil-test rates). "
    "Distinguish carefully between likely visual possibilities and confirmed field diagnosis. "
    "If the farmer describes symptoms without an image, still answer with likely causes AND specific options, "
    "and politely invite them to upload a daylight photo to narrow it down further."
)


def get_assistant_status() -> Dict:
    configured = bool(settings.gemini_api_key and settings.gemini_api_key.strip())
    return {
        "configured": configured,
        "provider": "google_gemini" if configured else "knowledge_base_fallback",
        "model": settings.gemini_model if configured else None,
        "message": (
            f"Live Gemini API ({settings.gemini_model}) is configured and active."
            if configured
            else "GEMINI_API_KEY is not set in backend/.env. Assistant is operating in verified Knowledge Base lookup mode."
        ),
    }


def _search_verified_kb(db: Session, message: str) -> List[Dict]:
    tokens = [t.lower().strip("?,.'!\"()") for t in message.split() if len(t) >= 4]
    if not tokens:
        return []

    crops = db.query(Crop).all()
    diseases = db.query(Disease).all()
    matches = []

    for d in diseases:
        hay = f"{d.name} {d.summary} {d.pathogen_type} {' '.join(d.symptoms or [])}".lower()
        score = sum(1 for tok in tokens if tok in hay)
        if score > 0:
            crop_name = d.crop.name if d.crop else ""
            matches.append((score + (1 if crop_name.lower() in message.lower() else 0), {
                "type": "disease",
                "title": f"{crop_name} – {d.name}",
                "pathogen_type": d.pathogen_type,
                "severity": d.severity_level,
                "summary": d.summary,
                "symptoms": d.symptoms,
                "prevention": d.prevention,
                "water_guidance": d.water_guidance,
            }))

    for c in crops:
        if c.name.lower() in message.lower():
            matches.append((2, {
                "type": "crop",
                "title": c.name,
                "summary": c.description,
                "water_needs": c.water_needs,
                "nutrient_notes": c.nutrient_notes,
                "irrigation_notes": c.irrigation_notes,
            }))

    matches.sort(key=lambda pair: pair[0], reverse=True)
    return [m[1] for m in matches[:4]]


async def generate_assistant_reply(
    db: Session,
    user_message: str,
    history: List[Dict],
    image_bytes: Optional[bytes] = None,
    image_mime: Optional[str] = None,
    analysis_context: Optional[Dict] = None,
    language: str = "en",
) -> Dict:
    kb_sources = _search_verified_kb(db, user_message)

    # Inject verified context text
    context_blocks = []
    if kb_sources:
        context_blocks.append("Verified AgriWise Knowledge Base excerpts:\n" + "\n".join(
            f"- {s['title']}: {s['summary']}" for s in kb_sources
        ))
    if analysis_context:
        context_blocks.append(
            "Latest uploaded image analysis metadata:\n"
            f"- Model status: {analysis_context.get('model_status')}\n"
            f"- Predicted crop: {analysis_context.get('predicted_crop')}\n"
            f"- Predicted disease: {analysis_context.get('predicted_disease')}\n"
            f"- Confidence: {analysis_context.get('confidence_score')}\n"
            f"- Uncertain flag: {analysis_context.get('is_uncertain')}\n"
            f"- Color metrics (non-diagnostic): {analysis_context.get('image_diagnostics', {}).get('color_distribution')}"
        )

    api_key = settings.gemini_api_key.strip()
    if not api_key:
        # Transparent non-LLM fallback using real KB lookup
        reply_lines = [
            "**Setup Notice:** Live Gemini AI (`GEMINI_API_KEY`) is not yet configured in `backend/.env`. "
            "Below is a transparent response built strictly from the verified AgriWise Knowledge Base."
        ]
        if image_bytes and analysis_context:
            if analysis_context.get("model_status") == "model_not_configured":
                reply_lines.append(
                    "\nI received your image and ran preprocessing/quality checks. Because the trained PyTorch "
                    "disease checkpoint is not yet installed, I cannot diagnose disease classes from the photo yet. "
                    f"Image quality status: **{analysis_context.get('image_diagnostics', {}).get('quality_status', 'Unknown')}**."
                )
            else:
                conf = analysis_context.get("confidence_score")
                conf_pct = f"{round(conf * 100, 1)}%" if conf is not None else "N/A"
                reply_lines.append(
                    f"\nVision model observation: **{analysis_context.get('predicted_crop')}** — "
                    f"**{analysis_context.get('predicted_disease') or 'Potentially Healthy'}** "
                    f"(confidence: {conf_pct})."
                )
        if kb_sources:
            reply_lines.append("\n**Relevant verified agronomic records:**")
            for src in kb_sources[:2]:
                reply_lines.append(f"- **{src['title']}**: {src['summary']}")
                if src.get("prevention"):
                    reply_lines.append(f"  - *Prevention:* {src['prevention'][0]}")
                if src.get("irrigation_notes"):
                    reply_lines.append(f"  - *Irrigation:* {src['irrigation_notes']}")
        elif any(w in user_message.lower() for w in ["yellow", "spot", "curl", "blight", "wilt", "rot", "pest"]):
            reply_lines.append(
                "\nYellowing, spotting, or curling leaves can stem from nutrient deficiencies, excess watering, "
                "root stress, insect vectors, or fungal/bacterial pathogens. Please upload a clear daylight "
                "close-up in **AI Crop Doctor** and check matching entries in the **Disease Knowledge Base**."
            )
        else:
            reply_lines.append(
                "\nAsk about any supported crop (Tomato, Potato, Rice, Maize, Cotton, Apple, Grape, Pepper, Wheat, Soybean) "
                "or common disease, or configure `GEMINI_API_KEY` for full multimodal conversational reasoning."
            )

        return {
            "reply": "\n".join(reply_lines),
            "provider_status": "api_not_configured",
            "sources": [{"title": s["title"], "type": s["type"]} for s in kb_sources],
        }

    # Live Gemini REST API call
    contents = []
    for h in history[-8:]:
        role = "model" if h["role"] == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": h["content"]}]})

    user_parts: List[Dict] = []
    prompt_text = user_message
    if context_blocks:
        prompt_text = "\n\n".join(context_blocks) + f"\n\nFarmer question: {user_message}"
    user_parts.append({"text": prompt_text})

    if image_bytes and image_mime:
        user_parts.append({
            "inline_data": {
                "mime_type": image_mime,
                "data": base64.b64encode(image_bytes).decode("ascii"),
            }
        })
    contents.append({"role": "user", "parts": user_parts})

    lang_instruction = (
        "\n\nIMPORTANT LANGUAGE REQUIREMENT: Reply clearly and naturally in **Telugu (తెలుగు)** "
        "script so a Telugu-speaking farmer can read or listen via text-to-speech. Keep common product/active-ingredient "
        "names recognizable (e.g., Neem oil / వేప నూనె, Urea / యూరియా, Spinosad, Copper oxychloride)."
        if str(language).lower().startswith("te")
        else ""
    )

    model_chain = []
    for m in [settings.gemini_model, "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"]:
        if m and m not in model_chain:
            model_chain.append(m)

    body = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT + lang_instruction}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.4, "maxOutputTokens": 1200},
    }

    retryable_statuses = {429, 500, 502, 503, 504}
    resp = None
    last_status = None
    last_err = None

    async with httpx.AsyncClient(timeout=30.0) as client:
        for candidate in model_chain:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{candidate}:generateContent"
            try:
                r = await client.post(url, params={"key": api_key}, json=body)
                if r.status_code == 200:
                    resp = r
                    break
                last_status = r.status_code
                if r.status_code not in retryable_statuses:
                    resp = r
                    break
            except Exception as exc:
                last_err = exc

    if resp is None or resp.status_code != 200:
        msg = (
            f"Gemini API is temporarily busy (HTTP {last_status}). Please try again in a few seconds."
            if last_status is not None
            else f"Unable to reach Gemini API right now: {last_err}"
        )
        return {
            "reply": msg,
            "provider_status": "api_error",
            "sources": [{"title": s["title"], "type": s["type"]} for s in kb_sources],
        }

    try:
        data = resp.json()
        text_out = (
            data.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "No text response received from Gemini.")
        )
        return {
            "reply": text_out,
            "provider_status": "gemini_live",
            "sources": [{"title": s["title"], "type": s["type"]} for s in kb_sources],
        }
    except Exception as exc:
        return {
            "reply": f"Unable to parse Gemini API response right now: {exc}",
            "provider_status": "api_error",
            "sources": [{"title": s["title"], "type": s["type"]} for s in kb_sources],
        }
