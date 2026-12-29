# Deploying AgriWise AI to Render (Permanent Public HTTPS URL)

AgriWise AI is pre-configured to deploy as a **single Docker web service** (React frontend + FastAPI backend + 198-crop catalog + trained `RandomForestRegressor` yield model + Gemini multimodal vision & assistant).

Your secrets (`backend/.env`, `GEMINI_API_KEY`) and local database (`*.sqlite3`) are already ignored by `.gitignore` and `.dockerignore`.

---

## Step 1: Push Project to GitHub

From `c:\Users\heman\OneDrive\Desktop\agriwise`:

```powershell
git init
git add .
git commit -m "Prepare AgriWise AI for Render deployment"
```

Create a new empty repository on [GitHub](https://github.com/new) (e.g. `agriwise-ai`), then push:

```powershell
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/agriwise-ai.git
git push -u origin main
```

---

## Step 2: Deploy on Render (One-Click Blueprint)

1. Sign in to [render.com](https://render.com) with GitHub.
2. Click **New + → Blueprint**.
3. Select your `agriwise-ai` repository — Render automatically detects `render.yaml` and `Dockerfile`.
4. When prompted for **`GEMINI_API_KEY`**, paste your Gemini API key from `backend/.env` (stored securely in Render's encrypted environment settings).
5. Click **Apply**.

Render will:
- Build the React frontend (`npm ci && npm run build`)
- Install the slim Python dependencies (`backend/requirements-deploy.txt`)
- Train `yield_model.joblib` inside the container
- Start FastAPI on `$PORT` and verify `/api/health`
- Give you a permanent HTTPS URL like `https://agriwise-ai.onrender.com`

---

## Important Free-Tier Notes

- **Cold starts:** On Render's free tier, the service sleeps after ~15 minutes of inactivity and takes ~30–60 seconds to wake on the first visit.
- **Database persistence:** Render's free tier uses ephemeral disk storage, so SQLite resets whenever the container restarts/redeploys (the 198 crops, 14 diseases, and admin account automatically re-seed on startup). For permanent user accounts/history across redeploys, set `DATABASE_MODE=mysql` and point to a managed MySQL database (e.g. Aiven / PlanetScale / Railway MySQL) in Render Environment Variables.
- **Auth requirement:** All 18 feature pages and feature API routes require login or creating an account. Only `/`, `/about`, `/contact`, `/auth`, and `/api/health` are public.
- **Admin login:** Render auto-generates `SEED_ADMIN_PASSWORD` (visible inside your Render service → **Environment** tab). You can change it there anytime.
