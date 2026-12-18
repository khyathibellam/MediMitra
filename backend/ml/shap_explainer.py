"""SHAP Explainable AI module for MediMitra diabetes risk predictions.

Uses shap.ExactExplainer over the complete saved Joblib preprocessing + Random Forest
pipeline (`diabetes_model.pkl`) with a reproducible background sample strictly from the
training split (no data leakage, no model retraining).
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import shap
from sklearn.model_selection import train_test_split

BASE_ML_DIR = Path(__file__).resolve().parent
DEFAULT_DATA_PATH = BASE_ML_DIR / "data" / "diabetes.csv"
DEFAULT_MODEL_PATH = BASE_ML_DIR / "diabetes_model.pkl"
DEFAULT_SHAP_DIR = BASE_ML_DIR / "evaluation_results" / "shap"

RANDOM_STATE = 42
BACKGROUND_SAMPLE_SIZE = 80

FEATURE_METADATA = {
    "Pregnancies": {
        "displayName": "Pregnancies",
        "unit": "",
        "zeroNote": None,
    },
    "Glucose": {
        "displayName": "Glucose Level",
        "unit": "mg/dL",
        "zeroNote": None,
    },
    "BloodPressure": {
        "displayName": "Blood Pressure",
        "unit": "mmHg",
        "zeroNote": None,
    },
    "SkinThickness": {
        "displayName": "Skin Thickness",
        "unit": "mm",
        "zeroNote": "Value 0 is imputed to the training median during preprocessing.",
    },
    "Insulin": {
        "displayName": "Insulin Level",
        "unit": "µU/mL",
        "zeroNote": "Value 0 is imputed to the training median during preprocessing.",
    },
    "BMI": {
        "displayName": "Body Mass Index (BMI)",
        "unit": "kg/m²",
        "zeroNote": None,
    },
    "DiabetesPedigreeFunction": {
        "displayName": "Diabetes Pedigree Function",
        "unit": "",
        "zeroNote": None,
    },
    "Age": {
        "displayName": "Age",
        "unit": "years",
        "zeroNote": None,
    },
}


class DiabetesShapExplainer:
    """Computes exact Shapley probability explanations for the saved MediMitra pipeline."""

    def __init__(
        self,
        model_path: Path = DEFAULT_MODEL_PATH,
        data_path: Path = DEFAULT_DATA_PATH,
    ) -> None:
        if not model_path.exists():
            raise FileNotFoundError(f"Saved model not found at {model_path}")
        if not data_path.exists():
            raise FileNotFoundError(f"Training dataset not found at {data_path}")

        artifact = joblib.load(model_path)
        self.pipeline = artifact["pipeline"] if isinstance(artifact, dict) else artifact
        self.model_name = (
            artifact.get("model_name", "Random Forest")
            if isinstance(artifact, dict)
            else "Random Forest"
        )
        self.feature_columns = (
            artifact.get("feature_columns", list(FEATURE_METADATA.keys()))
            if isinstance(artifact, dict)
            else list(FEATURE_METADATA.keys())
        )

        # Reconstruct ONLY the training split using the exact training seed to avoid data leakage
        df = pd.read_csv(data_path)
        X = df[self.feature_columns]
        y = df["Outcome"]
        X_train, X_test, y_train, y_test = train_test_split(
            X,
            y,
            test_size=0.20,
            stratify=y,
            random_state=RANDOM_STATE,
        )

        self.X_train = X_train
        self.X_test = X_test
        self.y_test = y_test
        self.background = X_train.sample(
            n=min(BACKGROUND_SAMPLE_SIZE, len(X_train)),
            random_state=RANDOM_STATE,
        )

        # Predict probability of class 1 (Diabetic Risk) through the full saved pipeline
        def predict_positive_proba(arr: np.ndarray) -> np.ndarray:
            frame = pd.DataFrame(arr, columns=self.feature_columns)
            return self.pipeline.predict_proba(frame)[:, 1]

        self.explainer = shap.ExactExplainer(
            predict_positive_proba,
            self.background,
            feature_names=self.feature_columns,
        )

    def _build_plain_description(
        self,
        feature: str,
        raw_value: float,
        shap_val: float,
    ) -> str:
        meta = FEATURE_METADATA.get(
            feature, {"displayName": feature, "unit": "", "zeroNote": None}
        )
        name = meta["displayName"]
        unit_suffix = f" {meta['unit']}" if meta["unit"] else ""
        pts = abs(shap_val * 100.0)

        if abs(shap_val) < 0.005:
            desc = (
                f"Your {name} ({raw_value}{unit_suffix}) had minimal effect on the "
                "model's estimated risk score compared to the baseline."
            )
        elif shap_val > 0:
            desc = (
                f"In the model's statistical pattern, your {name} ({raw_value}{unit_suffix}) "
                f"was associated with a higher estimated risk score (+{pts:.1f} percentage points vs. baseline)."
            )
        else:
            desc = (
                f"In the model's statistical pattern, your {name} ({raw_value}{unit_suffix}) "
                f"was associated with a lower estimated risk score (-{pts:.1f} percentage points vs. baseline)."
            )

        if raw_value == 0 and meta.get("zeroNote"):
            desc = f"{desc} ({meta['zeroNote']})"
        return desc

    def explain_instance(self, input_values: dict[str, Any]) -> dict[str, Any]:
        """Compute individual SHAP explanation aligned with the pipeline prediction."""
        row_dict = {col: float(input_values[col]) for col in self.feature_columns}
        input_df = pd.DataFrame([row_dict], columns=self.feature_columns)

        predicted_class = int(self.pipeline.predict(input_df)[0])
        predicted_prob = float(self.pipeline.predict_proba(input_df)[0, 1])

        shap_exp = self.explainer(input_df)
        base_value = float(shap_exp.base_values[0])
        shap_values = np.asarray(shap_exp.values[0], dtype=float)

        contributions = []
        for idx, col in enumerate(self.feature_columns):
            meta = FEATURE_METADATA.get(col, {"displayName": col, "unit": ""})
            val = row_dict[col]
            s_val = float(shap_values[idx])
            if s_val > 1e-6:
                direction = "increases"
            elif s_val < -1e-6:
                direction = "decreases"
            else:
                direction = "neutral"

            contributions.append(
                {
                    "feature": col,
                    "displayName": meta["displayName"],
                    "value": int(val) if col in ("Pregnancies", "Age") else round(val, 4),
                    "unit": meta["unit"],
                    "shapValue": round(s_val, 4),
                    "impactPercent": round(s_val * 100.0, 2),
                    "absImpact": round(abs(s_val), 4),
                    "direction": direction,
                    "description": self._build_plain_description(col, val, s_val),
                }
            )

        contributions.sort(key=lambda item: item["absImpact"], reverse=True)

        top_positive = [c for c in contributions if c["shapValue"] > 0][:3]
        top_negative = [c for c in contributions if c["shapValue"] < 0][:3]
        top_influential = contributions[:3]

        top_names = ", ".join(
            f"{c['displayName']} ({'+' if c['impactPercent'] >= 0 else ''}{c['impactPercent']:.1f}%)"
            for c in top_influential
        )
        predicted_label = (
            "Diabetic Risk" if predicted_class == 1 else "Non-Diabetic Risk"
        )

        summary_text = (
            f"Starting from a training baseline risk of {base_value * 100:.1f}%, "
            f"the {self.model_name} model estimated {predicted_prob * 100:.1f}% "
            f"({predicted_label}). The most influential factors for this reading were: {top_names}."
        )

        return {
            "explainerType": "SHAP ExactExplainer (Probability Scale)",
            "modelName": self.model_name,
            "predictedClass": predicted_class,
            "predictedLabel": predicted_label,
            "predictedProbability": round(predicted_prob, 4),
            "baseValue": round(base_value, 4),
            "basePercent": round(base_value * 100.0, 2),
            "topInfluentialFeatures": [c["displayName"] for c in top_influential],
            "positiveContributions": top_positive,
            "negativeContributions": top_negative,
            "contributions": contributions,
            "summaryText": summary_text,
            "disclaimer": (
                "MediMitra is an educational risk-screening prototype, not a medical diagnosis tool. "
                "SHAP values show how each input influenced the statistical model output and do not "
                "represent medical causes."
            ),
        }


def generate_shap_visualizations(
    output_dir: Path = DEFAULT_SHAP_DIR,
) -> dict[str, Any]:
    """Generate global feature importance, beeswarm, and individual waterfall plots."""
    output_dir.mkdir(parents=True, exist_ok=True)
    explainer_service = DiabetesShapExplainer()

    # Compute SHAP values across the held-out test set for global feature importance
    shap_test = explainer_service.explainer(explainer_service.X_test)
    mean_abs = np.mean(np.abs(shap_test.values), axis=0)

    importance_df = pd.DataFrame(
        {
            "feature": explainer_service.feature_columns,
            "mean_abs_shap": np.round(mean_abs, 4),
        }
    ).sort_values(by="mean_abs_shap", ascending=False)

    # 1. Global SHAP Feature Importance Bar Plot
    plt.figure(figsize=(8.8, 5.2))
    ordered = importance_df.sort_values(by="mean_abs_shap", ascending=True)
    plt.barh(ordered["feature"], ordered["mean_abs_shap"], color="#168BC0", edgecolor="#063B67")
    plt.xlabel("Mean |SHAP Value| (Impact on Predicted Risk Probability)", fontsize=10.5)
    plt.title(
        "MediMitra — Global SHAP Feature Importance (Test Set)",
        fontsize=12.5,
        fontweight="bold",
    )
    plt.grid(axis="x", alpha=0.25)
    plt.tight_layout()
    plt.savefig(output_dir / "shap_feature_importance.png", dpi=180)
    plt.close()

    # 2. Global SHAP Beeswarm Summary Plot
    plt.figure(figsize=(9.2, 5.8))
    shap.plots.beeswarm(shap_test, max_display=8, show=False)
    plt.title(
        "MediMitra — SHAP Summary Plot (Feature Values vs. Risk Impact)",
        fontsize=12.5,
        fontweight="bold",
    )
    plt.tight_layout()
    plt.savefig(output_dir / "shap_summary_beeswarm.png", dpi=180, bbox_inches="tight")
    plt.close()

    # 3. Individual Prediction Waterfall Plot (first diabetic test case)
    positive_indices = np.where(explainer_service.y_test.to_numpy() == 1)[0]
    sample_idx = int(positive_indices[0]) if len(positive_indices) > 0 else 0
    sample_row = explainer_service.X_test.iloc[sample_idx].to_dict()
    sample_explanation = explainer_service.explain_instance(sample_row)

    plt.figure(figsize=(9.2, 5.6))
    shap.plots.waterfall(shap_test[sample_idx], max_display=8, show=False)
    plt.title(
        "MediMitra — Individual Patient SHAP Waterfall Explanation",
        fontsize=12.5,
        fontweight="bold",
    )
    plt.tight_layout()
    plt.savefig(output_dir / "shap_individual_waterfall.png", dpi=180, bbox_inches="tight")
    plt.close()

    (output_dir / "shap_global_importance.json").write_text(
        json.dumps(
            {
                "globalFeatureImportance": importance_df.to_dict(orient="records"),
                "sampleIndividualExplanation": sample_explanation,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    return {
        "globalFeatureImportance": importance_df.to_dict(orient="records"),
        "sampleIndividualExplanation": sample_explanation,
        "charts": [
            str(output_dir / "shap_feature_importance.png"),
            str(output_dir / "shap_summary_beeswarm.png"),
            str(output_dir / "shap_individual_waterfall.png"),
        ],
    }


if __name__ == "__main__":
    results = generate_shap_visualizations()
    print("=== Global SHAP Feature Importance ===")
    print(pd.DataFrame(results["globalFeatureImportance"]).to_string(index=False))
    print("\n=== Sample Individual Explanation ===")
    print(json.dumps(results["sampleIndividualExplanation"], indent=2))
