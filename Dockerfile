# Stage 1: Build React + Vite frontend
FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# Stage 2: Slim Python FastAPI backend + ML yield model + built SPA
FROM python:3.12-slim AS runtime
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

# Copy & install slim production dependencies (no large PyTorch wheel; uses Gemini Vision)
COPY backend/requirements-deploy.txt /app/backend/requirements-deploy.txt
RUN pip install --upgrade pip && pip install -r /app/backend/requirements-deploy.txt

# Copy backend source & built frontend matching expected relative layout
COPY backend/ /app/backend/
COPY --from=frontend-build /app/frontend/dist /app/frontend/dist

WORKDIR /app/backend

# Ensure runtime directories exist and train yield RandomForest model inside container
RUN mkdir -p /app/backend/uploads /app/backend/ai_models/weights && \
    python ai_models/train_yield_model.py

EXPOSE 8000

# Honor PORT injected by Render / Railway / Fly.io
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
