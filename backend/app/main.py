from contextlib import asynccontextmanager
import logging
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.middleware.rate_limit import RateLimitMiddleware
from app.routers import admin, analysis, assistant, auth, contact, dashboard, ecosystem, knowledge, recommendations
from app.seed_data import seed_database

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("agriwise")
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.resolved_upload_dir.mkdir(parents=True, exist_ok=True)
    try:
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
        logger.info("AgriWise AI database initialized (mode=%s).", settings.database_mode)
    except Exception as exc:
        logger.error("Database startup initialization failed: %s", exc)
    yield


app = FastAPI(
    title="AgriWise AI API",
    description="Intelligent Crop Health Analysis and Agricultural Decision Support System",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RateLimitMiddleware, max_requests_per_minute=settings.rate_limit_per_minute)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred. Please try again later."},
    )


# Static uploaded images
settings.resolved_upload_dir.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(settings.resolved_upload_dir)), name="uploads")

# Routers
app.include_router(contact.router)
app.include_router(auth.router)
app.include_router(analysis.router)
app.include_router(assistant.router)
app.include_router(recommendations.router)
app.include_router(knowledge.router)
app.include_router(dashboard.router)
app.include_router(admin.router)
app.include_router(ecosystem.router)


FRONTEND_DIST = (Path(__file__).resolve().parent.parent.parent / "frontend" / "dist").resolve()

if (FRONTEND_DIST / "index.html").is_file():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path == "api" or full_path.startswith("uploads/"):
            return JSONResponse(status_code=404, content={"detail": "Not found"})
        if full_path:
            candidate = (FRONTEND_DIST / full_path).resolve()
            if candidate.is_relative_to(FRONTEND_DIST) and candidate.is_file():
                return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST / "index.html")
else:
    @app.get("/")
    def root():
        return {
            "name": "AgriWise AI",
            "version": "1.0.0",
            "docs": "/docs",
            "health": "/api/health",
        }
