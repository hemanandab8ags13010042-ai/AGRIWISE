# AgriWise AI – Model Training & Deployment Guide

This directory contains the computer vision and tabular ML pipelines used by the FastAPI backend.

## 1. Plant Disease Classification (PyTorch EfficientNet-B0 / ResNet50)

1. Use a Python 3.11–3.13 environment with PyTorch and TorchVision installed (GPU strongly recommended).
2. Download a suitable labeled dataset such as **PlantVillage** and combine with real-world field images (e.g., PlantDoc) organized into `train/` and `val/` class folders.
3. Train and export the checkpoint:
   ```bash
   python train_disease_model.py \
     --data-dir ./datasets/plant_disease \
     --arch efficientnet_b0 \
     --epochs 15 \
     --output ./weights/efficientnet_b0_plant_disease.pt
   ```
4. The FastAPI backend automatically detects `./weights/efficientnet_b0_plant_disease.pt` and switches `/api/analysis/analyze` from `model_not_configured` mode to live PyTorch inference.
5. Predictions below `CONFIDENCE_THRESHOLD` (default `0.65`) are automatically flagged as **uncertain** and prompt the farmer for a clearer image or expert agronomist verification.

## 2. Smart Crop Recommendation (scikit-learn RandomForest)

1. Obtain a labeled soil/climate CSV with columns `N,P,K,temperature,humidity,ph,rainfall,label`.
2. Train and save the model:
   ```bash
   python train_crop_model.py \
     --csv ./datasets/Crop_recommendation.csv \
     --output ./weights/crop_recommender_rf.joblib
   ```
3. Restart the backend. `/api/recommendations/crops` will automatically load the persisted RandomForest artifact and report `model_used: "random_forest_joblib"`.
