# AgriWise AI — Intelligent Crop Health Analysis & Agricultural Decision Support System

AgriWise AI is a full-stack agricultural AI SaaS platform built with **React + Vite + Tailwind CSS + Framer Motion + Recharts**, **FastAPI**, **MySQL 8.0** (with optional SQLite preview mode), **PyTorch** transfer learning (EfficientNet-B0 / ResNet50), and **Google Gemini** multimodal integration.

## Key Integrity Principles

- **Zero fabricated diagnoses**: If trained PyTorch weights are not yet placed at `backend/ai_models/weights/efficientnet_b0_plant_disease.pt`, `/api/analysis/analyze` performs real image validation, EXIF normalization, and objective quality/color metrics while transparently reporting `model_status: "model_not_configured"`.
- **Uncertainty flagging**: Predictions below `CONFIDENCE_THRESHOLD` (default `0.65`) are automatically marked uncertain and prompt for a clearer image or agronomist review.
- **No unsafe chemical dosage fabrication**: Fertilizer guidance analyzes N, P, K, and pH imbalances and recommends responsible organic/mineral options anchored to certified soil tests.
- **Transparent chatbot fallback**: Without `GEMINI_API_KEY`, AgriWise Assistant transparently operates in verified Knowledge Base lookup mode instead of pretending to run a live LLM.

## Project Architecture

```text
agriwise/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, rate limit, error handlers
│   │   ├── config.py            # Environment settings
│   │   ├── security.py          # Password hashing & JWT auth
│   │   ├── database.py          # SQLAlchemy engine (MySQL 8.0 / SQLite fallback)
│   │   ├── models.py            # ORM tables matching database/schema.sql
│   │   ├── schemas.py           # Pydantic request/response schemas
│   │   ├── seed_data.py         # Verified crops, diseases & settings seed data
│   │   ├── middleware/
│   │   │   └── rate_limit.py    # Sliding-window per-IP rate limiter
│   │   ├── routers/             # auth, analysis, assistant, recommendations, knowledge, dashboard, admin, contact
│   │   └── services/            # ai_vision, crop_ml, fertilizer_engine, irrigation_engine, gemini_service
│   ├── ai_models/               # preprocess.py, train_disease_model.py, train_crop_model.py, class_names.json
│   ├── database/schema.sql      # Complete MySQL 8.0 DDL schema
│   ├── tests/test_api.py        # Automated FastAPI integration tests
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── public/images/           # Bespoke agricultural visuals
    └── src/
        ├── components/          # layout, motion, ui
        ├── context/             # AuthContext, ToastContext
        ├── data/                # Supported crops, FAQs, demo testimonials
        ├── pages/               # All 16 application pages
        └── services/api.js      # Centralized API client
```

## 16 Included Pages

1. Home (`/`)
2. AI Crop Doctor (`/crop-doctor`)
3. Crop Identification (`/crop-identification`)
4. Disease Detection (`/disease-detection`)
5. Crop Recommendation (`/crop-recommendation`)
6. Fertilizer Recommendation (`/fertilizer-recommendation`)
7. Irrigation Planner (`/irrigation-planner`)
8. AI Farming Assistant (`/assistant`)
9. Disease Knowledge Base (`/knowledge-base`)
10. Farmer Dashboard (`/dashboard`, protected)
11. Analysis History (`/history`, protected)
12. User Profile (`/profile`, protected)
13. About Us (`/about`)
14. Contact Us (`/contact`)
15. Login, Registration & Password Reset (`/auth`)
16. Admin Dashboard (`/admin`, admin-only)

## Quick Start

### 1. Backend Setup (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `backend/.env` to set:
- `SECRET_KEY` (strong random secret)
- `DATABASE_MODE=mysql` and your MySQL 8.0 credentials (or `DATABASE_MODE=sqlite` for instant local preview)
- `GEMINI_API_KEY` (optional, enables live Gemini multimodal chatbot)
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (change immediately in production!)

Start the API server:

```powershell
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs: `http://127.0.0.1:8000/docs`

### 2. MySQL 8.0 Database Setup

Import the schema into MySQL Server 8.0:

```powershell
mysql -u root -p < backend\database\schema.sql
```

Create a dedicated user matching your `backend/.env`:

```sql
CREATE USER 'agriwise_user'@'localhost' IDENTIFIED BY 'your_secure_mysql_password';
GRANT ALL PRIVILEGES ON agriwise_ai.* TO 'agriwise_user'@'localhost';
FLUSH PRIVILEGES;
```

Tables are also auto-seeded with crops, diseases, settings, and the initial admin account on first startup.

### 3. Frontend Setup (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/uploads` requests directly to `http://127.0.0.1:8000`.

### 4. Training the AI Models

See [backend/ai_models/README.md](backend/ai_models/README.md) for instructions on training:
- **Plant Disease CNN** (`train_disease_model.py` — PyTorch EfficientNet-B0 / ResNet50 on PlantVillage + real field images)
- **Crop Recommendation ML** (`train_crop_model.py` — scikit-learn RandomForest)

### 5. Running Automated Backend Tests

```powershell
cd backend
pytest -v
```
