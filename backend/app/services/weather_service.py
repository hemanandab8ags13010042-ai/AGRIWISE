"""
Multi-provider zero-key live weather adapter with TTL caching and automatic failover.
Used by WeatherAgent, Disease Risk Monitoring, Yield Prediction, and Smart Simulator.

Provider failover chain (handles shared cloud IP HTTP 429 limits on Render/Vercel/etc.):
  Geocoding : Open-Meteo Geocoding -> OpenStreetMap Nominatim
  Forecast  : Open-Meteo -> MET Norway (yr.no 2.0) -> wttr.in -> manual fallback
"""

from collections import defaultdict
import time
from typing import Dict, List, Optional

import httpx

HTTP_HEADERS = {"User-Agent": "AgriWiseAI/1.0 (https://agriwise-ai-3778.onrender.com)"}
CACHE_TTL_SECONDS = 900  # 15 minutes
_GEO_CACHE: Dict[str, tuple[float, Dict]] = {}
_WEATHER_CACHE: Dict[str, tuple[float, Dict]] = {}


def geocode_location(location: str) -> Optional[Dict]:
    if not location or len(location.strip()) < 2:
        return None
    key = location.strip().lower()
    now = time.monotonic()
    if key in _GEO_CACHE and now - _GEO_CACHE[key][0] < 86400:
        return _GEO_CACHE[key][1]

    # 1. Open-Meteo Geocoding
    try:
        resp = httpx.get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": location.strip(), "count": 1, "language": "en", "format": "json"},
            headers=HTTP_HEADERS,
            timeout=6.0,
        )
        if resp.status_code == 200:
            results = resp.json().get("results") or []
            if results:
                r = results[0]
                geo = {
                    "name": f"{r.get('name')}, {r.get('admin1', '') or r.get('country', '')}".strip(", "),
                    "latitude": float(r["latitude"]),
                    "longitude": float(r["longitude"]),
                }
                _GEO_CACHE[key] = (now, geo)
                return geo
    except Exception:
        pass

    # 2. OpenStreetMap Nominatim fallback
    try:
        resp = httpx.get(
            "https://nominatim.openstreetmap.org/search",
            params={"q": location.strip(), "format": "json", "limit": 1, "addressdetails": 1},
            headers=HTTP_HEADERS,
            timeout=7.0,
        )
        if resp.status_code == 200:
            results = resp.json() or []
            if results:
                r = results[0]
                addr = r.get("address") or {}
                city = addr.get("city") or addr.get("town") or addr.get("county") or r.get("name") or location.strip()
                region = addr.get("state") or addr.get("country") or ""
                geo = {
                    "name": f"{city}, {region}".strip(", "),
                    "latitude": float(r["lat"]),
                    "longitude": float(r["lon"]),
                }
                _GEO_CACHE[key] = (now, geo)
                return geo
    except Exception:
        pass

    return None


def _fetch_open_meteo(lat: float, lon: float, resolved_name: str) -> Dict:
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
        headers=HTTP_HEADERS,
        timeout=7.0,
    )
    if resp.status_code != 200:
        raise ValueError(f"Open-Meteo HTTP {resp.status_code}")
    data = resp.json()
    cur = data.get("current", {})
    daily = data.get("daily", {})
    days: List[Dict] = []
    for i, d in enumerate(daily.get("time", [])):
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
        "wind_kmh": round(float(cur.get("wind_speed_10m", 0.0)), 1),
        "forecast_7d": days,
        "note": "Live weather fetched from Open-Meteo API.",
    }


def _fetch_met_norway(lat: float, lon: float, resolved_name: str) -> Dict:
    resp = httpx.get(
        "https://api.met.no/weatherapi/locationforecast/2.0/compact",
        params={"lat": round(lat, 4), "lon": round(lon, 4)},
        headers=HTTP_HEADERS,
        timeout=8.0,
    )
    if resp.status_code != 200:
        raise ValueError(f"MET Norway HTTP {resp.status_code}")
    series = resp.json().get("properties", {}).get("timeseries") or []
    if not series:
        raise ValueError("MET Norway empty timeseries")

    first = series[0]["data"]
    instant = first.get("instant", {}).get("details", {})
    next_1h = first.get("next_1_hours", {}).get("details", {})
    next_6h = first.get("next_6_hours", {}).get("details", {})
    cur_precip = next_1h.get("precipitation_amount")
    if cur_precip is None:
        cur_precip = next_6h.get("precipitation_amount", 0.0)

    # Aggregate into 7 daily summaries
    by_day = defaultdict(lambda: {"temps": [], "hums": [], "rain": 0.0})
    for entry in series:
        day_key = entry["time"][:10]
        d_inst = entry["data"].get("instant", {}).get("details", {})
        if d_inst.get("air_temperature") is not None:
            by_day[day_key]["temps"].append(float(d_inst["air_temperature"]))
        if d_inst.get("relative_humidity") is not None:
            by_day[day_key]["hums"].append(float(d_inst["relative_humidity"]))
        n1 = entry["data"].get("next_1_hours", {}).get("details", {})
        if n1.get("precipitation_amount") is not None:
            by_day[day_key]["rain"] += float(n1["precipitation_amount"])

    days: List[Dict] = []
    for day_key in sorted(by_day.keys())[:7]:
        bucket = by_day[day_key]
        temps = bucket["temps"]
        hums = bucket["hums"]
        days.append({
            "date": day_key,
            "temp_max": round(max(temps), 1) if temps else None,
            "temp_min": round(min(temps), 1) if temps else None,
            "rain_mm": round(bucket["rain"], 1),
            "humidity": round(sum(hums) / len(hums), 1) if hums else 65.0,
        })

    return {
        "source": "met_norway_live",
        "live": True,
        "location": resolved_name,
        "latitude": lat,
        "longitude": lon,
        "temperature_c": round(float(instant.get("air_temperature", 27.0)), 1),
        "humidity_percent": round(float(instant.get("relative_humidity", 65.0)), 1),
        "precipitation_mm": round(float(cur_precip or 0.0), 1),
        "wind_kmh": round(float(instant.get("wind_speed", 0.0)) * 3.6, 1),
        "forecast_7d": days,
        "note": "Live weather fetched from MET Norway (yr.no) API.",
    }


def _fetch_wttr(lat: float, lon: float, resolved_name: str) -> Dict:
    resp = httpx.get(
        f"https://wttr.in/{lat:.3f},{lon:.3f}",
        params={"format": "j1"},
        headers=HTTP_HEADERS,
        timeout=8.0,
    )
    if resp.status_code != 200:
        raise ValueError(f"wttr.in HTTP {resp.status_code}")
    data = resp.json()
    cur = (data.get("current_condition") or [{}])[0]
    days: List[Dict] = []
    for w in (data.get("weather") or [])[:7]:
        hourly = w.get("hourly") or []
        rain_total = sum(float(h.get("precipMM", 0) or 0) for h in hourly)
        avg_hum = sum(float(h.get("humidity", 65) or 65) for h in hourly) / max(len(hourly), 1)
        days.append({
            "date": w.get("date"),
            "temp_max": float(w.get("maxtempC", 0)),
            "temp_min": float(w.get("mintempC", 0)),
            "rain_mm": round(rain_total, 1),
            "humidity": round(avg_hum, 1),
        })

    return {
        "source": "wttr_live",
        "live": True,
        "location": resolved_name,
        "latitude": lat,
        "longitude": lon,
        "temperature_c": float(cur.get("temp_C", 27.0)),
        "humidity_percent": float(cur.get("humidity", 65.0)),
        "precipitation_mm": float(cur.get("precipMM", 0.0)),
        "wind_kmh": float(cur.get("windspeedKmph", 0.0)),
        "forecast_7d": days,
        "note": "Live weather fetched from wttr.in API.",
    }


def fetch_weather_summary(
    location: Optional[str] = None,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
) -> Dict:
    """Return live forecast + current conditions using multi-provider failover and 15-min caching."""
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

    cache_key = f"{round(lat, 2)}:{round(lon, 2)}"
    now = time.monotonic()
    if cache_key in _WEATHER_CACHE and now - _WEATHER_CACHE[cache_key][0] < CACHE_TTL_SECONDS:
        cached = dict(_WEATHER_CACHE[cache_key][1])
        cached["location"] = resolved_name
        return cached

    errors: List[str] = []
    for fetcher in (_fetch_open_meteo, _fetch_met_norway, _fetch_wttr):
        try:
            result = fetcher(lat, lon, resolved_name)
            _WEATHER_CACHE[cache_key] = (now, result)
            return result
        except Exception as exc:
            errors.append(str(exc))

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
        "note": f"All live weather providers unreachable ({'; '.join(errors)}). Using editable fallback defaults.",
    }
