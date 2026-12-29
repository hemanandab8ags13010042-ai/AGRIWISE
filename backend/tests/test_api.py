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


def _make_sample_png() -> bytes:
    img = Image.new("RGB", (256, 256), color=(64, 150, 72))
    buf = BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_health_endpoint(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert "database" in data
    assert "vision_model" in data
    assert "assistant" in data


def test_feature_endpoints_require_auth(client):
    assert client.get("/api/knowledge/crops").status_code == 401
    assert client.get("/api/knowledge/diseases").status_code == 401
    assert client.post("/api/analysis/analyze", files={"file": ("leaf.png", _make_sample_png(), "image/png")}).status_code == 401
    assert client.post("/api/assistant/chat", data={"message": "hello"}).status_code == 401
    assert client.post("/api/recommendations/crops", json={"soil_ph": 6.5, "nitrogen": 50, "phosphorus": 40, "potassium": 40, "temperature": 25, "humidity": 60, "rainfall": 50}).status_code == 401


def test_knowledge_base_seeded(client, auth_headers):
    crops = client.get("/api/knowledge/crops", headers=auth_headers)
    assert crops.status_code == 200
    names = {c["name"] for c in crops.json()}
    for required in ("Tomato", "Potato", "Rice", "Maize", "Cotton", "Apple", "Grape", "Pepper"):
        assert required in names

    diseases = client.get("/api/knowledge/diseases", headers=auth_headers)
    assert diseases.status_code == 200
    assert len(diseases.json()) >= 10


def test_image_analysis_upload_and_validation(client, auth_headers):
    # Reject invalid extension
    bad = client.post(
        "/api/analysis/analyze",
        headers=auth_headers,
        files={"file": ("note.txt", b"hello", "text/plain")},
    )
    assert bad.status_code == 400

    # Accept valid PNG
    ok = client.post(
        "/api/analysis/analyze",
        headers=auth_headers,
        files={"file": ("leaf.png", _make_sample_png(), "image/png")},
        data={"analysis_type": "crop_doctor"},
    )
    assert ok.status_code == 200
    body = ok.json()
    assert body["model_status"] in {"model_not_configured", "uncertain", "inference_completed"}
    assert "image_diagnostics" in body
    assert "color_distribution" in body["image_diagnostics"]


def test_recommendations_endpoints(client, auth_headers):
    crop_resp = client.post("/api/recommendations/crops", headers=auth_headers, json={
        "location": "Punjab",
        "soil_type": "Loamy",
        "soil_ph": 6.4,
        "nitrogen": 80,
        "phosphorus": 55,
        "potassium": 65,
        "temperature": 24,
        "humidity": 68,
        "rainfall": 85,
        "irrigation_availability": "Moderate",
        "season": "Kharif / Summer",
    })
    assert crop_resp.status_code == 200
    assert len(crop_resp.json()["recommended_crops"]) >= 3

    fert_resp = client.post("/api/recommendations/fertilizer", headers=auth_headers, json={
        "crop_name": "Tomato",
        "soil_type": "Loamy",
        "soil_ph": 5.5,
        "nitrogen": 35,
        "phosphorus": 40,
        "potassium": 65,
        "growth_stage": "Vegetative",
        "prefer_organic": True,
    })
    assert fert_resp.status_code == 200
    assert "safety_notice" in fert_resp.json()

    irrig_resp = client.post("/api/recommendations/irrigation", headers=auth_headers, json={
        "crop_name": "Tomato",
        "soil_type": "Loamy",
        "growth_stage": "Flowering",
        "temperature_c": 29,
        "humidity_percent": 58,
        "recent_rainfall_mm": 0,
        "forecast_rainfall_mm": 0,
        "water_availability": "Moderate",
        "irrigation_method": "Drip",
    })
    assert irrig_resp.status_code == 200
    assert len(irrig_resp.json()["seven_day_schedule"]) == 7


def test_assistant_and_contact(client, auth_headers):
    chat = client.post("/api/assistant/chat", headers=auth_headers, data={
        "message": "My tomato leaves have dark concentric spots like early blight"
    })
    assert chat.status_code == 200
    assert chat.json()["reply"]

    contact = client.post("/api/contact", json={
        "name": "Test Farmer",
        "email": "test.farmer@example.com",
        "subject": "Sensor integration question",
        "message": "Can we import lab soil tests directly into AgriWise AI?",
    })
    assert contact.status_code == 201


def test_auth_and_private_access(client):
    reg = client.post("/api/auth/register", json={
        "full_name": "Riya Patel",
        "email": "riya.test.agriwise@example.com",
        "password": "StrongPassword123!",
        "farm_name": "Green Valley Farm",
        "location": "Gujarat",
    })
    assert reg.status_code in (201, 409)
    login = client.post("/api/auth/login", json={
        "email": "riya.test.agriwise@example.com",
        "password": "StrongPassword123!",
    })
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == "riya.test.agriwise@example.com"

    dash = client.get("/api/dashboard/summary", headers=headers)
    assert dash.status_code == 200

    # Regular farmer must NOT access admin endpoint
    admin_check = client.get("/api/admin/overview", headers=headers)
    assert admin_check.status_code == 403
