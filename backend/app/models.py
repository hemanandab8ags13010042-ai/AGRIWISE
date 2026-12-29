from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.mysql import LONGTEXT
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(180), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="farmer", index=True)
    farm_name = Column(String(150), nullable=True)
    location = Column(String(150), nullable=True)
    farm_size_acres = Column(Float, nullable=True)
    primary_crops = Column(String(255), nullable=True)
    phone = Column(String(40), nullable=True)
    preferred_language = Column(String(32), nullable=False, default="en")
    is_active = Column(Boolean, nullable=False, default=True)
    reset_token = Column(String(128), nullable=True)
    reset_token_expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    analyses = relationship("PlantAnalysis", back_populates="user")
    saved_reports = relationship("SavedReport", back_populates="user", cascade="all, delete-orphan")


class Crop(Base):
    __tablename__ = "crops"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(80), unique=True, nullable=False)
    scientific_name = Column(String(120), nullable=True)
    category = Column(String(60), nullable=False)
    description = Column(Text, nullable=False)
    ideal_temp_min = Column(Float, nullable=True)
    ideal_temp_max = Column(Float, nullable=True)
    ideal_ph_min = Column(Float, nullable=True)
    ideal_ph_max = Column(Float, nullable=True)
    ideal_rainfall_mm = Column(Float, nullable=True)
    soil_types = Column(String(180), nullable=True)
    seasons = Column(String(120), nullable=True)
    water_needs = Column(String(40), nullable=False, default="Moderate")
    growth_duration_days = Column(Integer, nullable=True)
    nutrient_notes = Column(Text, nullable=True)
    irrigation_notes = Column(Text, nullable=True)
    image_url = Column(String(255), nullable=True)
    model_supported = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)

    diseases = relationship("Disease", back_populates="crop", cascade="all, delete-orphan")


class Disease(Base):
    __tablename__ = "diseases"

    id = Column(Integer, primary_key=True, index=True)
    crop_id = Column(Integer, ForeignKey("crops.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    model_class_key = Column(String(160), unique=True, nullable=True)
    pathogen_type = Column(String(60), nullable=False, index=True)
    severity_level = Column(String(20), nullable=False, default="Moderate")
    summary = Column(Text, nullable=False)
    symptoms = Column(JSON, nullable=False)
    causes = Column(JSON, nullable=False)
    prevention = Column(JSON, nullable=False)
    management = Column(JSON, nullable=False)
    water_guidance = Column(Text, nullable=True)
    soil_guidance = Column(Text, nullable=True)
    fertilizer_guidance = Column(Text, nullable=True)
    sunlight_guidance = Column(Text, nullable=True)
    pest_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)

    crop = relationship("Crop", back_populates="diseases")


class PlantAnalysis(Base):
    __tablename__ = "plant_analyses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    crop_id = Column(Integer, ForeignKey("crops.id", ondelete="SET NULL"), nullable=True)
    disease_id = Column(Integer, ForeignKey("diseases.id", ondelete="SET NULL"), nullable=True)
    analysis_type = Column(String(32), nullable=False, default="crop_doctor")
    image_filename = Column(String(255), nullable=False)
    image_path = Column(String(500), nullable=False)
    image_data = Column(Text().with_variant(LONGTEXT, "mysql"), nullable=True)
    image_width = Column(Integer, nullable=True)
    image_height = Column(Integer, nullable=True)
    image_format = Column(String(20), nullable=True)
    model_status = Column(String(40), nullable=False, index=True)
    model_name = Column(String(120), nullable=True)
    predicted_crop = Column(String(100), nullable=True)
    predicted_disease = Column(String(140), nullable=True)
    health_status = Column(String(60), nullable=False, default="Pending Review")
    confidence_score = Column(Float, nullable=True)
    severity_estimate = Column(String(40), nullable=True)
    is_uncertain = Column(Boolean, nullable=False, default=False)
    top_predictions = Column(JSON, nullable=True)
    image_diagnostics = Column(JSON, nullable=True)
    visible_observations = Column(JSON, nullable=True)
    recommendations_json = Column(JSON, nullable=True)
    notes = Column(Text, nullable=True)
    is_saved = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utcnow, index=True)

    user = relationship("User", back_populates="analyses")
    crop = relationship("Crop")
    disease = relationship("Disease")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    module_type = Column(String(32), nullable=False, index=True)
    crop_name = Column(String(100), nullable=False)
    input_payload = Column(JSON, nullable=False)
    result_payload = Column(JSON, nullable=False)
    summary = Column(Text, nullable=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)


class CropRecommendation(Base):
    __tablename__ = "crop_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    location = Column(String(150), nullable=True)
    soil_type = Column(String(60), nullable=True)
    soil_ph = Column(Float, nullable=False)
    nitrogen = Column(Float, nullable=False)
    phosphorus = Column(Float, nullable=False)
    potassium = Column(Float, nullable=False)
    temperature = Column(Float, nullable=False)
    humidity = Column(Float, nullable=False)
    rainfall = Column(Float, nullable=False)
    irrigation_availability = Column(String(60), nullable=True)
    season = Column(String(60), nullable=True)
    model_used = Column(String(100), nullable=False)
    recommended_crops = Column(JSON, nullable=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)


class ChatHistory(Base):
    __tablename__ = "chat_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    session_id = Column(String(80), nullable=False, index=True)
    role = Column(String(20), nullable=False)
    content = Column(Text, nullable=False)
    image_filename = Column(String(255), nullable=True)
    image_data = Column(Text().with_variant(LONGTEXT, "mysql"), nullable=True)
    analysis_id = Column(Integer, ForeignKey("plant_analyses.id", ondelete="SET NULL"), nullable=True)
    provider_status = Column(String(60), nullable=False, default="knowledge_base_lookup")
    sources_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)


class SavedReport(Base):
    __tablename__ = "saved_reports"
    __table_args__ = (UniqueConstraint("user_id", "analysis_id", name="uq_user_analysis"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    analysis_id = Column(Integer, ForeignKey("plant_analyses.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(180), nullable=False)
    farmer_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)

    user = relationship("User", back_populates="saved_reports")
    analysis = relationship("PlantAnalysis")


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(180), nullable=False)
    subject = Column(String(180), nullable=False)
    message = Column(Text, nullable=False)
    status = Column(String(20), nullable=False, default="new")
    created_at = Column(DateTime, nullable=False, default=utcnow)


class SystemSetting(Base):
    __tablename__ = "system_settings"

    id = Column(Integer, primary_key=True, index=True)
    setting_key = Column(String(100), unique=True, nullable=False)
    setting_value = Column(Text, nullable=False)
    description = Column(String(255), nullable=True)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)


# =====================================================================
# Ecosystem Upgrade Models (strictly additive — existing tables untouched)
# =====================================================================

class FarmField(Base):
    """Virtual Digital Twin plot owned by a farmer."""
    __tablename__ = "farm_fields"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    name = Column(String(120), nullable=False)
    crop_name = Column(String(100), nullable=False)
    area_acres = Column(Float, nullable=False, default=1.0)
    soil_type = Column(String(60), nullable=False, default="Loamy")
    soil_ph = Column(Float, nullable=True, default=6.5)
    location = Column(String(150), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    planting_date = Column(String(20), nullable=True)
    growth_stage = Column(String(60), nullable=False, default="Vegetative")
    irrigation_method = Column(String(50), nullable=False, default="Drip")
    health_score = Column(Float, nullable=False, default=82.0)
    status = Column(String(40), nullable=False, default="Active")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)
    updated_at = Column(DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    logs = relationship("FieldLog", back_populates="field", cascade="all, delete-orphan")


class FieldLog(Base):
    """Events and observations recorded against a Digital Twin field."""
    __tablename__ = "field_logs"

    id = Column(Integer, primary_key=True, index=True)
    field_id = Column(Integer, ForeignKey("farm_fields.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    log_type = Column(String(40), nullable=False, default="observation")  # irrigation, diagnosis, stage, input, observation
    title = Column(String(160), nullable=False)
    details = Column(Text, nullable=True)
    analysis_id = Column(Integer, ForeignKey("plant_analyses.id", ondelete="SET NULL"), nullable=True)
    event_date = Column(String(20), nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)

    field = relationship("FarmField", back_populates="logs")


class CropCalendarTask(Base):
    """Scheduled crop operations and reminders."""
    __tablename__ = "crop_calendar_tasks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    field_id = Column(Integer, ForeignKey("farm_fields.id", ondelete="SET NULL"), nullable=True)
    crop_name = Column(String(100), nullable=False)
    title = Column(String(160), nullable=False)
    category = Column(String(50), nullable=False, default="general")  # sowing, irrigation, fertilizer, scouting, harvest
    due_date = Column(String(20), nullable=False, index=True)
    priority = Column(String(20), nullable=False, default="Medium")
    notes = Column(Text, nullable=True)
    completed = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)


class FarmExpense(Base):
    """Cultivation cost and revenue ledger."""
    __tablename__ = "farm_expenses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    field_id = Column(Integer, ForeignKey("farm_fields.id", ondelete="SET NULL"), nullable=True)
    crop_name = Column(String(100), nullable=False)
    entry_type = Column(String(20), nullable=False, default="expense")  # expense | revenue
    category = Column(String(60), nullable=False, default="Input")
    description = Column(String(220), nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), nullable=False, default="INR")
    entry_date = Column(String(20), nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)


class AgentRun(Base):
    """Persisted Multi-Agent coordinator execution records."""
    __tablename__ = "agent_runs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    goal = Column(Text, nullable=False)
    selected_agents = Column(JSON, nullable=False)
    conflicts_resolved = Column(JSON, nullable=True)
    agent_outputs = Column(JSON, nullable=False)
    combined_plan = Column(JSON, nullable=False)
    total_latency_ms = Column(Float, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)


class AerialAnalysis(Base):
    """Satellite & drone vegetation-health analysis records."""
    __tablename__ = "aerial_analyses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    field_id = Column(Integer, ForeignKey("farm_fields.id", ondelete="SET NULL"), nullable=True)
    source_type = Column(String(40), nullable=False, default="drone_rgb")
    image_filename = Column(String(255), nullable=False)
    image_data = Column(Text().with_variant(LONGTEXT, "mysql"), nullable=True)
    indices_json = Column(JSON, nullable=False)
    canopy_pct = Column(Float, nullable=False, default=0.0)
    stressed_pct = Column(Float, nullable=False, default=0.0)
    bare_soil_pct = Column(Float, nullable=False, default=0.0)
    health_score = Column(Float, nullable=False, default=0.0)
    heatmap_b64 = Column(Text().with_variant(LONGTEXT, "mysql"), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utcnow)


class YieldPrediction(Base):
    """Saved ML crop yield forecasts with uncertainty ranges."""
    __tablename__ = "yield_predictions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    crop_name = Column(String(100), nullable=False)
    location = Column(String(150), nullable=True)
    area_acres = Column(Float, nullable=False, default=1.0)
    input_payload = Column(JSON, nullable=False)
    predicted_yield_t_ha = Column(Float, nullable=False)
    lower_bound_t_ha = Column(Float, nullable=False)
    upper_bound_t_ha = Column(Float, nullable=False)
    total_estimated_tonnes = Column(Float, nullable=False)
    model_used = Column(String(100), nullable=False)
    created_at = Column(DateTime, nullable=False, default=utcnow)
