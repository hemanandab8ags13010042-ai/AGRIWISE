"""
AgriWise AI - Crop Recommendation ML Training Script (scikit-learn RandomForest)

Expected CSV columns: N,P,K,temperature,humidity,ph,rainfall,label
Usage:
  python train_crop_model.py --csv ./datasets/Crop_recommendation.csv \
    --output ./weights/crop_recommender_rf.joblib
"""

import argparse
from pathlib import Path
import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split


FEATURE_COLS = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]


def main():
    parser = argparse.ArgumentParser(description="Train AgriWise AI Crop Recommendation Model")
    parser.add_argument("--csv", required=True, help="Path to Crop_recommendation.csv dataset")
    parser.add_argument("--output", default="./weights/crop_recommender_rf.joblib")
    args = parser.parse_args()

    df = pd.read_csv(args.csv)
    missing = [c for c in FEATURE_COLS + ["label"] if c not in df.columns]
    if missing:
        raise ValueError(f"Missing required columns in CSV: {missing}")

    X = df[FEATURE_COLS]
    y = df["label"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=250,
        max_depth=16,
        min_samples_split=3,
        random_state=42,
        n_jobs=-1,
    )
    clf.fit(X_train, y_train)
    preds = clf.predict(X_test)
    acc = accuracy_score(y_test, preds)
    print(f"Crop Recommendation Test Accuracy: {acc:.4f}")
    print(classification_report(y_test, preds))

    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {"model": clf, "features": FEATURE_COLS, "accuracy": float(acc)},
        out,
    )
    print(f"Saved trained model to {out}")


if __name__ == "__main__":
    main()
