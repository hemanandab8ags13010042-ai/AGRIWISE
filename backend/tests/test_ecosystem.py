import pytest
from io import BytesIO
import sys
from pathlib import Path
from PIL import Image
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="module")
def auth_headers(client):
    client.post("/api/auth/register", json={
        "full_name": "Riya Patel",
        "email": "riya.test.agriwise@example.com",
        "password": "StrongPassword123!",
        "farm_name": "Green Valley Farm",
        "location": "Gujarat",
    })
    login = client.post("/api/auth/login", json={
        "email": "riya.test.agriwise@example.com",
        "password": "StrongPassword123!",
    })
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def _sample_field_png() -> bytes:
    img = Image.new("RGB", (256, 256), color=(50, 145, 65))
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_ecosystem_endpoints_require_auth(client):
    assert client.get("/api/ecosystem/ml/metrics").status_code == 401
    assert client.get("/api/ecosystem/knowledge-graph").status_code == 401
    assert client.get("/api/ecosystem/fields").status_code == 401
    assert client.get("/api/ecosystem/analytics/overview").status_code == 401


def test_ml_metrics_and_yield_prediction(client, auth_headers):
    m = client.get("/api/ecosystem/ml/metrics", headers=auth_headers)
    assert m.status_code == 200
    assert m.json()["yield_model"]["ready"] is True
    assert m.json()["yield_model"]["cv_metrics"]["r2"] > 0.7

    y = client.post("/api/ecosystem/yield/predict", headers=auth_headers, json={
        "crop_name": "Maize",
        "area_acres": 4.0,
        "temperature_c": 26,
        "rainfall_mm": 750,
        "humidity_percent": 65,
        "soil_ph": 6.4,
        "nitrogen": 80,
        "phosphorus": 48,
        "potassium": 40,
        "irrigation_level": "Moderate",
    })
    assert y.status_code == 200
    body = y.json()
    assert body["lower_bound_t_ha"] <= body["predicted_yield_t_ha"] <= body["upper_bound_t_ha"]


def test_smart_simulator(client, auth_headers):
    r = client.post("/api/ecosystem/simulator/compare", headers=auth_headers, json={
        "baseline": {"crop_name": "Rice", "area_acres": 2, "temperature_c": 28, "rainfall_mm": 1000, "humidity_percent": 78, "soil_ph": 6.2, "nitrogen": 70, "phosphorus": 40, "potassium": 40, "irrigation_level": "Moderate"},
        "scenarios": [
            {"label": "Drip Upgrade", "irrigation_level": "Drip", "nitrogen": 95},
            {"label": "Drought Stress", "rainfall_mm": 400, "irrigation_level": "Low"},
        ],
    })
    assert r.status_code == 200
    assert len(r.json()["scenarios"]) == 2


def test_multi_agent_coordinator(client, auth_headers):
    r = client.post("/api/ecosystem/multi-agent/run", headers=auth_headers, json={
        "goal": "My maize leaves are yellowing and rain is coming — give a disease, fertilizer, and irrigation plan.",
        "crop_name": "Maize",
        "irrigation_method": "Sprinkler",
        "soil_ph": 6.2,
        "nitrogen": 40,
        "humidity_percent": 82,
        "rainfall_mm": 8,
    })
    assert r.status_code == 200
    data = r.json()
    assert "PlanningAgent" in data["selected_agents"]
    assert len(data["agent_outputs"]) >= 4


def test_disease_risk_and_knowledge_graph(client, auth_headers):
    risk = client.post("/api/ecosystem/disease-risk", headers=auth_headers, json={
        "crop_name": "Tomato",
        "temperature_c": 20,
        "humidity_percent": 85,
        "rainfall_mm": 9,
        "field_observations": "morning dew and spots on lower leaves",
        "use_live_weather": False,
    })
    assert risk.status_code == 200
    assert risk.json()["overall_risk_score"] > 50

    graph = client.get("/api/ecosystem/knowledge-graph?crop=Tomato", headers=auth_headers)
    assert graph.status_code == 200
    assert graph.json()["summary"]["total_nodes"] >= 4
    assert len(graph.json()["edges"]) >= 3


def test_aerial_vegetation_analysis(client, auth_headers):
    r = client.post(
        "/api/ecosystem/aerial/analyze",
        headers=auth_headers,
        files={"file": ("field.png", _sample_field_png(), "image/png")},
        data={"source_type": "drone_rgb"},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["canopy_pct"] > 50
    assert body["heatmap_data_url"].startswith("data:image/jpeg;base64,")


def test_digital_twin_calendar_finance_and_analytics(client, auth_headers):
    f = client.post("/api/ecosystem/fields", headers=auth_headers, json={"name": "Test Block Z", "crop_name": "Tomato", "area_acres": 2.5, "soil_type": "Loamy", "soil_ph": 6.4})
    assert f.status_code == 201
    fid = f.json()["id"]

    log = client.post(f"/api/ecosystem/fields/{fid}/logs", headers=auth_headers, json={"log_type": "irrigation", "title": "Drip 16mm"})
    assert log.status_code == 201

    cal = client.post("/api/ecosystem/calendar/generate", headers=auth_headers, json={"crop_name": "Tomato", "planting_date": "2026-12-21", "field_id": fid})
    assert cal.status_code == 200
    assert len(cal.json()["tasks"]) == 8

    est = client.post("/api/ecosystem/finance/estimate", headers=auth_headers, json={"crop_name": "Maize", "area_acres": 3, "market_price_per_tonne": 22000})
    assert est.status_code == 200
    assert "roi_percent" in est.json()

    en = client.post("/api/ecosystem/finance", headers=auth_headers, json={"crop_name": "Tomato", "entry_type": "expense", "category": "Seed", "description": "Hybrid seed packet", "amount": 2500})
    assert en.status_code == 201

    ov = client.get("/api/ecosystem/analytics/overview", headers=auth_headers)
    assert ov.status_code == 200
    assert "kpis" in ov.json()

    # Clean up test field
    client.delete(f"/api/ecosystem/fields/{fid}", headers=auth_headers)
    client.delete(f"/api/ecosystem/finance/{en.json()['id']}", headers=auth_headers)
