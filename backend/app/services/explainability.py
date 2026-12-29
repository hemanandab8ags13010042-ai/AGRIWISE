"""
AgriWise AI - Explainable AI (XAI) Visual Attention & Stress Heatmap Generator.

Produces transparent visual overlays for uploaded plant images:
1. Diagnostic Stress Attention Map (chlorotic yellowing, necrotic brown/dark lesions,
   and high-contrast edge anomalies highlighted over the leaf/cob surface as base64 PNG).
2. Real PyTorch Grad-CAM helper (used automatically when a local CNN checkpoint is loaded).
"""

import base64
from io import BytesIO
from typing import Dict, Optional

import numpy as np
from PIL import Image


def _apply_jet_colormap(intensity: np.ndarray) -> np.ndarray:
    """Map [0, 1] float intensity array to clean thermal RGBA colormap (blue→emerald→amber→red)."""
    x = np.clip(intensity, 0.0, 1.0)
    r = np.clip(1.5 - np.abs(4.0 * x - 3.0), 0.0, 1.0)
    g = np.clip(1.5 - np.abs(4.0 * x - 2.0), 0.0, 1.0)
    b = np.clip(1.5 - np.abs(4.0 * x - 1.0), 0.0, 1.0)
    rgb = np.stack([r, g, b], axis=-1)
    # Alpha scales smoothly so healthy background remains legible
    alpha = np.clip((x - 0.12) * 1.15, 0.0, 0.80)
    return (np.concatenate([rgb, alpha[..., None]], axis=-1) * 255).astype(np.uint8)


def generate_diagnostic_heatmap(image: Image.Image, size: int = 384) -> Dict:
    """
    Generate an explainable pixel-attention overlay highlighting chlorosis, necrosis,
    and localized texture lesions directly on the uploaded plant photograph.
    """
    rgb_img = image.convert("RGB").copy()
    rgb_img.thumbnail((size, size))
    arr = np.asarray(rgb_img, dtype=np.float32) / 255.0
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # Yellowing / chlorosis stress signal
    yellow_stress = np.clip((r * 0.6 + g * 0.5 - b * 0.9) - 0.25, 0.0, 1.0) * np.clip(1.0 - np.abs(r - g) * 2.5, 0.0, 1.0)
    # Necrotic brown / dark lesion signal
    brown_stress = np.clip((r - g * 0.85) * 1.6, 0.0, 1.0) * np.clip(0.85 - b, 0.0, 1.0)
    # High-gradient edge/hole anomaly (catches chewing holes & sharp blight rings)
    luma = 0.299 * r + 0.587 * g + 0.114 * b
    gx = np.abs(np.diff(luma, axis=1, prepend=luma[:, :1]))
    gy = np.abs(np.diff(luma, axis=0, prepend=luma[:1, :]))
    edge_stress = np.clip((gx + gy) * 2.4, 0.0, 1.0)

    combined = np.clip(yellow_stress * 0.95 + brown_stress * 1.15 + edge_stress * 0.45, 0.0, 1.0)
    # Soft 3x3 box smoothing for clean readable blobs
    for _ in range(3):
        padded = np.pad(combined, 1, mode="edge")
        combined = (
            padded[:-2, :-2] + padded[:-2, 1:-1] + padded[:-2, 2:]
            + padded[1:-1, :-2] + padded[1:-1, 1:-1] + padded[1:-1, 2:]
            + padded[2:, :-2] + padded[2:, 1:-1] + padded[2:, 2:]
        ) / 9.0

    # Normalize relative to image maximum (if meaningful)
    max_val = float(np.max(combined))
    if max_val > 0.08:
        heat = np.clip(combined / max_val, 0.0, 1.0)
    else:
        heat = combined

    rgba = _apply_jet_colormap(heat)
    overlay = Image.fromarray(rgba, mode="RGBA")
    blended = Image.alpha_composite(rgb_img.convert("RGBA"), overlay).convert("RGB")

    buf_heat = BytesIO()
    blended.save(buf_heat, format="JPEG", quality=85)
    b64_heat = base64.b64encode(buf_heat.getvalue()).decode("ascii")

    hotspot_pct = round(float(np.mean(heat > 0.55) * 100), 1)
    yellow_hotspot_pct = round(float(np.mean(yellow_stress > 0.25) * 100), 1)
    lesion_hotspot_pct = round(float(np.mean(brown_stress > 0.28) * 100), 1)

    return {
        "method": "Diagnostic Stress Attention Overlay (Chlorosis / Necrosis / Lesion Gradients)",
        "heatmap_data_url": f"data:image/jpeg;base64,{b64_heat}",
        "attention_hotspot_pct": hotspot_pct,
        "chlorosis_region_pct": yellow_hotspot_pct,
        "lesion_region_pct": lesion_hotspot_pct,
        "explanation": (
            "Warm red/amber regions highlight pixels exhibiting elevated yellowing (chlorosis), "
            "dark brown/necrotic discoloration, or sharp lesion/hole edges. Blue/transparent areas "
            "represent comparatively uniform healthy tissue or background."
        ),
    }


def try_gradcam_overlay(
    model, tensor, target_class_idx: int, original_image: Image.Image, target_layer: Optional[object] = None
) -> Optional[Dict]:
    """Generate genuine PyTorch Grad-CAM when a local CNN checkpoint is active."""
    try:
        import torch

        if target_layer is None:
            # EfficientNet-B0 or ResNet50 last conv block
            if hasattr(model, "features"):
                target_layer = model.features[-1]
            elif hasattr(model, "layer4"):
                target_layer = model.layer4[-1]
            else:
                return None

        activations = []
        gradients = []

        def fwd_hook(_m, _inp, out):
            activations.append(out)

        def bwd_hook(_m, _gin, gout):
            gradients.append(gout[0])

        h1 = target_layer.register_forward_hook(fwd_hook)
        h2 = target_layer.register_full_backward_hook(bwd_hook)
        try:
            model.zero_grad()
            out = model(tensor)
            score = out[0, target_class_idx]
            score.backward()
        finally:
            h1.remove()
            h2.remove()

        if not activations or not gradients:
            return None

        act = activations[0].detach()[0]
        grad = gradients[0].detach()[0]
        weights = grad.mean(dim=(1, 2), keepdim=True)
        cam = torch.relu((weights * act).sum(dim=0)).cpu().numpy()
        cam = (cam - cam.min()) / max(float(cam.max() - cam.min()), 1e-6)

        rgb_img = original_image.convert("RGB").resize((384, 384))
        cam_img = Image.fromarray((cam * 255).astype(np.uint8)).resize(rgb_img.size, Image.Resampling.BILINEAR)
        cam_arr = np.asarray(cam_img, dtype=np.float32) / 255.0
        overlay = Image.fromarray(_apply_jet_colormap(cam_arr), mode="RGBA")
        blended = Image.alpha_composite(rgb_img.convert("RGBA"), overlay).convert("RGB")

        buf = BytesIO()
        blended.save(buf, format="JPEG", quality=85)
        return {
            "method": "PyTorch Grad-CAM (Convolutional Layer Attribution)",
            "heatmap_data_url": f"data:image/jpeg;base64,{base64.b64encode(buf.getvalue()).decode('ascii')}",
            "attention_hotspot_pct": round(float(np.mean(cam_arr > 0.55) * 100), 1),
            "explanation": "Regions highlighted in red/amber contributed most strongly to the CNN's top predicted class.",
        }
    except Exception:
        return None
