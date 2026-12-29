-- =====================================================================
-- AgriWise AI - MySQL 8.0 Relational Database Schema
-- Intelligent Crop Health Analysis and Agricultural Decision Support
-- =====================================================================

CREATE DATABASE IF NOT EXISTS agriwise_ai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE agriwise_ai;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('farmer', 'admin') NOT NULL DEFAULT 'farmer',
  farm_name VARCHAR(150) NULL,
  location VARCHAR(150) NULL,
  farm_size_acres DECIMAL(10, 2) NULL,
  primary_crops VARCHAR(255) NULL,
  phone VARCHAR(40) NULL,
  preferred_language VARCHAR(32) NOT NULL DEFAULT 'en',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  reset_token VARCHAR(128) NULL,
  reset_token_expires_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- 2. Crops
CREATE TABLE IF NOT EXISTS crops (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  scientific_name VARCHAR(120) NULL,
  category VARCHAR(60) NOT NULL,
  description TEXT NOT NULL,
  ideal_temp_min DECIMAL(5, 2) NULL,
  ideal_temp_max DECIMAL(5, 2) NULL,
  ideal_ph_min DECIMAL(4, 2) NULL,
  ideal_ph_max DECIMAL(4, 2) NULL,
  ideal_rainfall_mm DECIMAL(7, 2) NULL,
  soil_types VARCHAR(180) NULL,
  seasons VARCHAR(120) NULL,
  water_needs VARCHAR(40) NOT NULL DEFAULT 'Moderate',
  growth_duration_days INT NULL,
  nutrient_notes TEXT NULL,
  irrigation_notes TEXT NULL,
  image_url VARCHAR(255) NULL,
  model_supported BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Diseases
CREATE TABLE IF NOT EXISTS diseases (
  id INT AUTO_INCREMENT PRIMARY KEY,
  crop_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  model_class_key VARCHAR(160) NULL UNIQUE,
  pathogen_type VARCHAR(60) NOT NULL,
  severity_level ENUM('Low', 'Moderate', 'High', 'Critical') NOT NULL DEFAULT 'Moderate',
  summary TEXT NOT NULL,
  symptoms JSON NOT NULL,
  causes JSON NOT NULL,
  prevention JSON NOT NULL,
  management JSON NOT NULL,
  water_guidance TEXT NULL,
  soil_guidance TEXT NULL,
  fertilizer_guidance TEXT NULL,
  sunlight_guidance TEXT NULL,
  pest_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE CASCADE,
  INDEX idx_diseases_crop (crop_id),
  INDEX idx_diseases_pathogen (pathogen_type)
) ENGINE=InnoDB;

-- 4. PlantAnalyses
CREATE TABLE IF NOT EXISTS plant_analyses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  crop_id INT NULL,
  disease_id INT NULL,
  analysis_type ENUM('crop_doctor', 'crop_identification', 'disease_detection') NOT NULL DEFAULT 'crop_doctor',
  image_filename VARCHAR(255) NOT NULL,
  image_path VARCHAR(500) NOT NULL,
  image_width INT NULL,
  image_height INT NULL,
  image_format VARCHAR(20) NULL,
  model_status ENUM('inference_completed', 'uncertain', 'model_not_configured') NOT NULL,
  model_name VARCHAR(120) NULL,
  predicted_crop VARCHAR(100) NULL,
  predicted_disease VARCHAR(140) NULL,
  health_status VARCHAR(60) NOT NULL DEFAULT 'Unknown',
  confidence_score DECIMAL(5, 4) NULL,
  severity_estimate VARCHAR(40) NULL,
  is_uncertain BOOLEAN NOT NULL DEFAULT FALSE,
  top_predictions JSON NULL,
  image_diagnostics JSON NULL,
  visible_observations JSON NULL,
  recommendations_json JSON NULL,
  notes TEXT NULL,
  is_saved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE SET NULL,
  FOREIGN KEY (disease_id) REFERENCES diseases(id) ON DELETE SET NULL,
  INDEX idx_analyses_user_created (user_id, created_at),
  INDEX idx_analyses_status (model_status)
) ENGINE=InnoDB;

-- 5. Recommendations (Fertilizer & Irrigation general decision records)
CREATE TABLE IF NOT EXISTS recommendations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  module_type ENUM('fertilizer', 'irrigation') NOT NULL,
  crop_name VARCHAR(100) NOT NULL,
  input_payload JSON NOT NULL,
  result_payload JSON NOT NULL,
  summary TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_recs_user_type (user_id, module_type)
) ENGINE=InnoDB;

-- 6. CropRecommendations (Smart Crop Recommendation ML outputs)
CREATE TABLE IF NOT EXISTS crop_recommendations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  location VARCHAR(150) NULL,
  soil_type VARCHAR(60) NULL,
  soil_ph DECIMAL(4, 2) NOT NULL,
  nitrogen DECIMAL(7, 2) NOT NULL,
  phosphorus DECIMAL(7, 2) NOT NULL,
  potassium DECIMAL(7, 2) NOT NULL,
  temperature DECIMAL(5, 2) NOT NULL,
  humidity DECIMAL(5, 2) NOT NULL,
  rainfall DECIMAL(7, 2) NOT NULL,
  irrigation_availability VARCHAR(60) NULL,
  season VARCHAR(60) NULL,
  model_used VARCHAR(100) NOT NULL,
  recommended_crops JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_crop_recs_user (user_id, created_at)
) ENGINE=InnoDB;

-- 7. ChatHistory
CREATE TABLE IF NOT EXISTS chat_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  session_id VARCHAR(80) NOT NULL,
  role ENUM('user', 'assistant') NOT NULL,
  content TEXT NOT NULL,
  image_filename VARCHAR(255) NULL,
  analysis_id INT NULL,
  provider_status VARCHAR(60) NOT NULL DEFAULT 'knowledge_base_fallback',
  sources_json JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (analysis_id) REFERENCES plant_analyses(id) ON DELETE SET NULL,
  INDEX idx_chat_session (session_id, created_at),
  INDEX idx_chat_user (user_id, created_at)
) ENGINE=InnoDB;

-- 8. SavedReports
CREATE TABLE IF NOT EXISTS saved_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  analysis_id INT NOT NULL,
  title VARCHAR(180) NOT NULL,
  farmer_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (analysis_id) REFERENCES plant_analyses(id) ON DELETE CASCADE,
  UNIQUE KEY uq_user_analysis (user_id, analysis_id)
) ENGINE=InnoDB;

-- 9. Contact Messages
CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL,
  subject VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('new', 'reviewed', 'resolved') NOT NULL DEFAULT 'new',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 10. System Settings
CREATE TABLE IF NOT EXISTS system_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  description VARCHAR(255) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =====================================================================
-- Ecosystem Upgrade Tables (additive migration for MySQL 8.0)
-- =====================================================================

CREATE TABLE IF NOT EXISTS farm_fields (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  name VARCHAR(120) NOT NULL,
  crop_name VARCHAR(100) NOT NULL,
  area_acres DECIMAL(10, 2) NOT NULL DEFAULT 1.00,
  soil_type VARCHAR(60) NOT NULL DEFAULT 'Loamy',
  soil_ph DECIMAL(4, 2) NULL DEFAULT 6.50,
  location VARCHAR(150) NULL,
  latitude DECIMAL(9, 6) NULL,
  longitude DECIMAL(9, 6) NULL,
  planting_date VARCHAR(20) NULL,
  growth_stage VARCHAR(60) NOT NULL DEFAULT 'Vegetative',
  irrigation_method VARCHAR(50) NOT NULL DEFAULT 'Drip',
  health_score DECIMAL(5, 2) NOT NULL DEFAULT 82.00,
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_fields_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS field_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  field_id INT NOT NULL,
  user_id INT NULL,
  log_type VARCHAR(40) NOT NULL DEFAULT 'observation',
  title VARCHAR(160) NOT NULL,
  details TEXT NULL,
  analysis_id INT NULL,
  event_date VARCHAR(20) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (field_id) REFERENCES farm_fields(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (analysis_id) REFERENCES plant_analyses(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS crop_calendar_tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  field_id INT NULL,
  crop_name VARCHAR(100) NOT NULL,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  due_date VARCHAR(20) NOT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'Medium',
  notes TEXT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (field_id) REFERENCES farm_fields(id) ON DELETE SET NULL,
  INDEX idx_cal_due (due_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS farm_expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  field_id INT NULL,
  crop_name VARCHAR(100) NOT NULL,
  entry_type ENUM('expense', 'revenue') NOT NULL DEFAULT 'expense',
  category VARCHAR(60) NOT NULL DEFAULT 'Input',
  description VARCHAR(220) NOT NULL,
  amount DECIMAL(14, 2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  entry_date VARCHAR(20) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (field_id) REFERENCES farm_fields(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS agent_runs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  goal TEXT NOT NULL,
  selected_agents JSON NOT NULL,
  conflicts_resolved JSON NULL,
  agent_outputs JSON NOT NULL,
  combined_plan JSON NOT NULL,
  total_latency_ms DECIMAL(10, 2) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS aerial_analyses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  field_id INT NULL,
  source_type VARCHAR(40) NOT NULL DEFAULT 'drone_rgb',
  image_filename VARCHAR(255) NOT NULL,
  indices_json JSON NOT NULL,
  canopy_pct DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  stressed_pct DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  bare_soil_pct DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  health_score DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  heatmap_b64 LONGTEXT NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (field_id) REFERENCES farm_fields(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS yield_predictions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  crop_name VARCHAR(100) NOT NULL,
  location VARCHAR(150) NULL,
  area_acres DECIMAL(10, 2) NOT NULL DEFAULT 1.00,
  input_payload JSON NOT NULL,
  predicted_yield_t_ha DECIMAL(10, 3) NOT NULL,
  lower_bound_t_ha DECIMAL(10, 3) NOT NULL,
  upper_bound_t_ha DECIMAL(10, 3) NOT NULL,
  total_estimated_tonnes DECIMAL(12, 3) NOT NULL,
  model_used VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
