from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# ---------- Auth & User ----------
class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    farm_name: Optional[str] = Field(None, max_length=150)
    location: Optional[str] = Field(None, max_length=150)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=120)
    farm_name: Optional[str] = Field(None, max_length=150)
    location: Optional[str] = Field(None, max_length=150)
    farm_size_acres: Optional[float] = Field(None, ge=0, le=1000000)
    primary_crops: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=40)
    preferred_language: Optional[str] = Field(None, max_length=32)


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=8, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    role: str
    farm_name: Optional[str] = None
    location: Optional[str] = None
    farm_size_acres: Optional[float] = None
    primary_crops: Optional[str] = None
    phone: Optional[str] = None
    preferred_language: str
    is_active: bool
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Knowledge Base ----------
class CropCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    scientific_name: Optional[str] = None
    category: str = Field(..., min_length=2, max_length=60)
    description: str
    ideal_temp_min: Optional[float] = None
    ideal_temp_max: Optional[float] = None
    ideal_ph_min: Optional[float] = None
    ideal_ph_max: Optional[float] = None
    ideal_rainfall_mm: Optional[float] = None
    soil_types: Optional[str] = None
    seasons: Optional[str] = None
    water_needs: str = "Moderate"
    growth_duration_days: Optional[int] = None
    nutrient_notes: Optional[str] = None
    irrigation_notes: Optional[str] = None
    model_supported: bool = False


class CropOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    scientific_name: Optional[str] = None
    category: str
    description: str
    ideal_temp_min: Optional[float] = None
    ideal_temp_max: Optional[float] = None
    ideal_ph_min: Optional[float] = None
    ideal_ph_max: Optional[float] = None
    ideal_rainfall_mm: Optional[float] = None
    soil_types: Optional[str] = None
    seasons: Optional[str] = None
    water_needs: str
    growth_duration_days: Optional[int] = None
    nutrient_notes: Optional[str] = None
    irrigation_notes: Optional[str] = None
    image_url: Optional[str] = None
    model_supported: bool


class DiseaseCreate(BaseModel):
    crop_id: int
    name: str = Field(..., min_length=2, max_length=120)
    model_class_key: Optional[str] = None
    pathogen_type: str
    severity_level: str = "Moderate"
    summary: str
    symptoms: List[str]
    causes: List[str]
    prevention: List[str]
    management: List[str]
    water_guidance: Optional[str] = None
    soil_guidance: Optional[str] = None
    fertilizer_guidance: Optional[str] = None
    sunlight_guidance: Optional[str] = None
    pest_notes: Optional[str] = None


class DiseaseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    crop_id: int
    crop_name: Optional[str] = None
    name: str
    model_class_key: Optional[str] = None
    pathogen_type: str
    severity_level: str
    summary: str
    symptoms: List[str]
    causes: List[str]
    prevention: List[str]
    management: List[str]
    water_guidance: Optional[str] = None
    soil_guidance: Optional[str] = None
    fertilizer_guidance: Optional[str] = None
    sunlight_guidance: Optional[str] = None
    pest_notes: Optional[str] = None


# ---------- Analysis & Saved Reports ----------
class SaveReportRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=180)
    farmer_notes: Optional[str] = Field(None, max_length=2000)


# ---------- Recommendations ----------
class CropRecommendationInput(BaseModel):
    location: Optional[str] = Field(None, max_length=150)
    soil_type: str = Field("Loamy", max_length=60)
    soil_ph: float = Field(..., ge=3.0, le=10.0)
    nitrogen: float = Field(..., ge=0, le=300)
    phosphorus: float = Field(..., ge=0, le=300)
    potassium: float = Field(..., ge=0, le=400)
    temperature: float = Field(..., ge=-5, le=55)
    humidity: float = Field(..., ge=5, le=100)
    rainfall: float = Field(..., ge=0, le=5000)
    irrigation_availability: str = Field("Moderate", max_length=60)
    season: str = Field("Kharif / Summer", max_length=60)


class FertilizerInput(BaseModel):
    crop_name: str = Field(..., min_length=2, max_length=80)
    soil_type: str = Field("Loamy", max_length=60)
    soil_ph: float = Field(..., ge=3.0, le=10.0)
    nitrogen: float = Field(..., ge=0, le=300)
    phosphorus: float = Field(..., ge=0, le=300)
    potassium: float = Field(..., ge=0, le=400)
    organic_matter_percent: Optional[float] = Field(None, ge=0, le=20)
    growth_stage: str = Field("Vegetative", max_length=60)
    prefer_organic: bool = False


class IrrigationInput(BaseModel):
    crop_name: str = Field(..., min_length=2, max_length=80)
    soil_type: str = Field("Loamy", max_length=60)
    growth_stage: str = Field("Vegetative", max_length=60)
    temperature_c: float = Field(..., ge=0, le=55)
    humidity_percent: float = Field(..., ge=5, le=100)
    recent_rainfall_mm: float = Field(0, ge=0, le=500)
    forecast_rainfall_mm: float = Field(0, ge=0, le=500)
    water_availability: str = Field("Moderate", max_length=60)
    irrigation_method: str = Field("Drip", max_length=60)


# ---------- Contact & Admin ----------
class ContactCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    subject: str = Field(..., min_length=3, max_length=180)
    message: str = Field(..., min_length=10, max_length=4000)


class AdminUserUpdate(BaseModel):
    role: Optional[str] = None
    is_active: Optional[bool] = None


class SystemSettingUpdate(BaseModel):
    setting_value: str
    description: Optional[str] = None
