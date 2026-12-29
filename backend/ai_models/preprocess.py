"""Reusable image validation and preprocessing utilities for AgriWise AI."""

from io import BytesIO
from typing import Dict, Tuple
import numpy as np
from PIL import Image, ImageOps

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
IMAGENET_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
IMAGENET_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def validate_and_load_image(raw_bytes: bytes, max_mb: int = 10) -> Tuple[Image.Image, Dict]:
    """Validate uploaded bytes as a real JPG/JPEG/PNG/WEBP image and return RGB PIL Image."""
    if not raw_bytes:
        raise ValueError("Uploaded file is empty.")
    if len(raw_bytes) > max_mb * 1024 * 1024:
        raise ValueError(f"Image exceeds maximum allowed size of {max_mb} MB.")

    try:
        with Image.open(BytesIO(raw_bytes)) as img:
            fmt = (img.format or "").upper()
            if fmt not in ALLOWED_FORMATS:
                raise ValueError(
                    f"Unsupported image format '{fmt or 'unknown'}'. Allowed formats: JPG, JPEG, PNG, WEBP."
                )
            img.load()
            oriented = ImageOps.exif_transpose(img).convert("RGB")
            width, height = oriented.size
            if width < 64 or height < 64:
                raise ValueError("Image resolution is too small (minimum 64x64 pixels).")
            metadata = {
                "format": fmt,
                "width": width,
                "height": height,
                "file_size_kb": round(len(raw_bytes) / 1024, 1),
                "aspect_ratio": round(width / max(height, 1), 2),
            }
            return oriented, metadata
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError(f"Invalid or corrupted image file: {exc}")


def compute_image_diagnostics(image: Image.Image) -> Dict:
    """
    Compute objective image quality & color composition diagnostics (NOT a disease diagnosis).
    Helps farmers verify lighting, sharpness, and leaf visibility before classification.
    """
    resized = image.resize((224, 224))
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    # Luminance & contrast
    luma = 0.299 * r + 0.587 * g + 0.114 * b
    brightness = float(np.mean(luma))
    contrast = float(np.std(luma))

    # Simple gradient sharpness proxy
    gx = np.diff(luma, axis=1)
    gy = np.diff(luma, axis=0)
    sharpness = float((np.mean(gx ** 2) + np.mean(gy ** 2)) * 1000.0)

    # Plant canopy color ratios (informational color metrics only)
    total_px = float(arr.shape[0] * arr.shape[1])
    green_mask = (g > r * 1.05) & (g > b * 1.05) & (g > 0.18)
    yellow_mask = (r > 0.45) & (g > 0.40) & (b < 0.35) & (np.abs(r - g) < 0.20)
    brown_mask = (r > 0.25) & (r < 0.65) & (g > 0.12) & (g < 0.45) & (b < 0.28) & (r > g)

    green_pct = round(float(np.sum(green_mask)) / total_px * 100, 1)
    yellow_pct = round(float(np.sum(yellow_mask)) / total_px * 100, 1)
    brown_pct = round(float(np.sum(brown_mask)) / total_px * 100, 1)

    quality_notes = []
    if brightness < 0.22:
        quality_notes.append("Image appears underexposed. Natural daylight produces clearer results.")
    elif brightness > 0.85:
        quality_notes.append("Image appears overexposed. Avoid harsh direct glare on leaves.")
    if sharpness < 1.2:
        quality_notes.append("Image may be slightly blurry. Hold camera steady and tap to focus on the leaf.")
    if green_pct + yellow_pct + brown_pct < 12:
        quality_notes.append("Limited plant foliage detected in frame. Move closer so the leaf fills most of the photo.")
    if not quality_notes:
        quality_notes.append("Image lighting, framing, and sharpness look good for analysis.")

    return {
        "brightness_score": round(brightness * 100, 1),
        "contrast_score": round(contrast * 100, 1),
        "sharpness_score": round(min(sharpness * 10, 100.0), 1),
        "color_distribution": {
            "green_foliage_pct": green_pct,
            "yellow_chlorotic_pct": yellow_pct,
            "brown_necrotic_pct": brown_pct,
        },
        "quality_status": "Good" if len(quality_notes) == 1 and "look good" in quality_notes[0] else "Needs Review",
        "quality_notes": quality_notes,
        "disclaimer": (
            "Color and quality diagnostics are objective image statistics only, "
            "not a trained disease diagnosis."
        ),
    }


def preprocess_for_cnn(image: Image.Image, size: int = 224) -> np.ndarray:
    """Return NCHW float32 normalized tensor array ready for EfficientNet/ResNet inference."""
    resized = image.resize((size, size), Image.Resampling.BILINEAR)
    arr = np.asarray(resized, dtype=np.float32) / 255.0
    norm = (arr - IMAGENET_MEAN) / IMAGENET_STD
    return np.transpose(norm, (2, 0, 1))[np.newaxis, ...]
