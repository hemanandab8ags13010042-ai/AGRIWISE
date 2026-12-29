"""
Free zero-key live weather adapter (Open-Meteo API) with clean offline/manual fallback.
Used by WeatherAgent, Disease Risk Monitoring, Yield Prediction, and Smart Simulator.
"""

from typing import Dict, List, Optional
import httpx


def geocode_location(location: str) -> Optional[Dict]:
    if not location or len(location.strip()) < 2:
        return None
    try:
        resp = httpx.get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": location.strip(), "count": 1, "language": "en", "format": "json"},
            timeout=6.0,
        )
        if resp.status_code != 200:
            return None
        results = resp.json().get("results") or []
        if not results:
            return None
        r = results[0]
        return {
            "name": f"{r.get('name')}, {r.get('admin1', '') or r.get('country', '')}".strip(", "),
            "latitude": float(r["latitude"]),
            "longitude": float(r["longitude"]),
        }
    except Exception:
        return None


def fetch_weather_summary(
    location: Optional[str] = None,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
) -> Dict:
    """Return live 7-day forecast + current conditions from Open-Meteo or graceful manual fallback."""
    resolved_name = location or "Selected Coordinates"
    lat, lon = latitude, longitude

    if (lat is None or lon is None) and location:
        geo = geocode_location(location)
        if geo:
            lat, lon = geo["latitude"], geo["longitude"]
            resolved_name = geo["name"]

    if lat is None or lon is None:
        return {
            "source": "manual_fallback",
            "live": False,
            "location": location or "Default",
            "temperature_c": 27.0,
            "humidity_percent": 65.0,
            "precipitation_mm": 0.0,
            "forecast_7d": [],
            "note": "Live weather unavailable (provide a recognizable city/location or enter weather manually).",
        }

    try:
        resp = httpx.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
                "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean",
                "forecast_days": 7,
                "timezone": "auto",
            },
            timeout=7.0,
        )
        if resp.status_code != 200:
            raise ValueError(f"HTTP {resp.status_code}")
        data = resp.json()
        cur = data.get("current", {})
        daily = data.get("daily", {})
        days: List[Dict] = []
        times = daily.get("time", [])
        for i, d in enumerate(times):
            days.append({
                "date": d,
                "temp_max": daily.get("temperature_2m_max", [None])[i],
                "temp_min": daily.get("temperature_2m_min", [None])[i],
                "rain_mm": daily.get("precipitation_sum", [0])[i] or 0,
                "humidity": daily.get("relative_humidity_2m_mean", [65])[i] or 65,
            })

        return {
            "source": "open_meteo_live",
            "live": True,
            "location": resolved_name,
            "latitude": lat,
            "longitude": lon,
            "temperature_c": float(cur.get("temperature_2m", 27.0)),
            "humidity_percent": float(cur.get("relative_humidity_2m", 65.0)),
            "precipitation_mm": float(cur.get("precipitation", 0.0)),
            "wind_kmh": float(cur.get("wind_speed_10m", 0.0)),
            "forecast_7d": days,
            "note": "Live weather fetched from Open-Meteo API.",
        }
    except Exception as exc:
        return {
            "source": "manual_fallback",
            "live": False,
            "location": resolved_name,
            "latitude": lat,
            "longitude": lon,
            "temperature_c": 27.0,
            "humidity_percent": 65.0,
            "precipitation_mm": 0.0,
            "forecast_7d": [],
            "note": f"Could not reach Open-Meteo ({exc}). Using editable fallback defaults.",
        }
