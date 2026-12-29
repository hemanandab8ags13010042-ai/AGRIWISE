"""Helpers for persisting compact image previews directly in the database."""

import base64
from io import BytesIO
from PIL import Image


def image_to_data_url(image: Image.Image, max_px: int = 640, quality: int = 78) -> str:
    """Return a compact JPEG base64 data URI suitable for DB persistence."""
    thumb = image.convert("RGB").copy()
    thumb.thumbnail((max_px, max_px))
    buf = BytesIO()
    thumb.save(buf, format="JPEG", quality=quality, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"
