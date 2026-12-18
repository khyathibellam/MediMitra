"""Evaluation utilities for MediMitra diabetes risk models.

Computes clinical classification metrics (Accuracy, Precision, Recall, F1, ROC-AUC,
Confusion Matrix counts), saves comparison tables, generates ROC and confusion matrix
charts, and supports standalone re-evaluation of the saved Joblib pipeline.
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
import seaborn as sns
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import train_test_split

RANDOM_STATE = 42
FEATURE_COLUMNS = [
    "Pregnancies",
    "Glucose",
    "BloodPressure",
    "SkinThickness",
    "Insulin",
    "BMI",
    "DiabetesPedigreeFunction",
    "Age",
]
TARGET_COLUMN = "Outcome"

BASE_ML_DIR = Path(__file__).resolve().parent
DEFAULT_DATA_PATH = BASE_ML_DIR / "data" / "diabetes.csv"
DEFAULT_MODEL_PATH = BASE_ML_DIR / "diabetes_model.pkl"
DEFAULT_RESULTS_DIR = BASE_ML_DIR / "evaluation_results"


def compute_classification_metrics(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    y_prob: np.ndarray,
) -> dict[str, Any]:
    """Return metrics focusing on diabetic class (1) recall, false positives, and ROC-AUC."""
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    accuracy = accuracy_score(y_true, y_pred)
    precision = precision_score(y_true, y_pred, pos_label=1, zero_division=0)
    recall = recall_from_counts(tp, fn)
    f1 = f1_score(y_true, y_pred, pos_label=1, zero_division=0)
    specificity = tn / (tn + fp) if (tn + fp) > 0 else 0.0
    roc_auc = roc_auc_score(y_true, y_prob)

    # Composite clinical screening score prioritizing diabetic recall while balancing F1, ROC-AUC, and precision
    clinical_score = (
        0.40 * recall + 0.30 * f1 + 0.20 * roc_auc + 0.10 * precision
    )

    return {
        "accuracy": round(float(accuracy), 4),
        "precision": round(float(precision), 4),
        "recall": round(float(recall), 4),
        "f1_score": round(float(f1), 4),
        "roc_auc": round(float(roc_auc), 4),
        "specificity": round(float(specificity), 4),
        "clinical_score": round(float(clinical_score), 4),
        "tp": int(tp),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
    }


def recall_from_counts(tp: int, fn: int) -> float:
    denom = tp + fn
    return float(tp / denom) if denom > 0 else 0.0


def get_positive_probabilities(model: Any, X: pd.DataFrame) -> np.ndarray:
    """Extract predicted probability (or normalized decision score) for class 1."""
    if hasattr(model, "predict_proba"):
        return model.predict_proba(X)[:, 1]
    scores = model.decision_function(X)
    min_s, max_s = float(np.min(scores)), float(np.max(scores))
    if max_s == min_s:
        return np.zeros_like(scores, dtype=float)
    return (scores - min_s) / (max_s - min_s)


def save_roc_curves(
    roc_entries: list[dict[str, Any]],
    output_path: Path,
) -> None:
    """Plot and save combined ROC curves for all evaluated models."""
    plt.figure(figsize=(8.5, 6.2))
    palette = ["#063B67", "#075B91", "#168BC0", "#42D6D9", "#2E7D32"]

    for idx, entry in enumerate(roc_entries):
        fpr, tpr, _ = roc_curve(entry["y_true"], entry["y_prob"])
        color = palette[idx % len(palette)]
        plt.plot(
            fpr,
            tpr,
            lw=2.2,
            color=color,
            label=f"{entry['name']} (AUC = {entry['roc_auc']:.4f})",
        )

    plt.plot([0, 1], [0, 1], linestyle="--", color="#8A9BA8", lw=1.3, label="Random Baseline")
    plt.xlim([0.0, 1.0])
    plt.ylim([0.0, 1.03])
    plt.xlabel("False Positive Rate (1 - Specificity)", fontsize=11)
    plt.ylabel("True Positive Rate (Diabetic Recall)", fontsize=11)
    plt.title("MediMitra — ROC Curve Comparison (Test Set)", fontsize=13, fontweight="bold")
    plt.legend(loc="lower right", frameon=True)
    plt.grid(alpha=0.25)
    plt.tight_layout()
    plt.savefig(output_path, dpi=180)
    plt.close()


def save_confusion_matrices(
    cm_entries: list[dict[str, Any]],
    output_path: Path,
) -> None:
    """Plot and save a grid of confusion matrices for all models."""
    n_models = len(cm_entries)
    cols = 3
    rows = (n_models + cols - 1) // cols
    fig, axes = plt.subplots(rows, cols, figsize=(14, 4.5 * rows))
    axes_flat = np.array(axes).reshape(-1)

    for idx, entry in enumerate(cm_entries):
        ax = axes_flat[idx]
        cm = confusion_matrix(entry["y_true"], entry["y_pred"], labels=[0, 1])
        sns.heatmap(
            cm,
            annot=True,
            fmt="d",
            cmap="Blues",
            cbar=False,
            ax=ax,
            xticklabels=["Non-Diabetic (0)", "Diabetic (1)"],
            yticklabels=["Non-Diabetic (0)", "Diabetic (1)"],
        )
        ax.set_title(
            f"{entry['name']}\nRecall={entry['recall']:.3f} | FP={entry['fp']} | FN={entry['fn']}",
            fontsize=10.5,
            fontweight="bold",
        )
        ax.set_xlabel("Predicted Label")
        ax.set_ylabel("True Label")

    for j in range(n_models, len(axes_flat)):
        axes_flat[j].axis("off")

    fig.suptitle(
        "MediMitra — Confusion Matrices on Held-Out Stratified Test Set",
        fontsize=13.5,
        fontweight="bold",
    )
    plt.tight_layout()
    plt.savefig(output_path, dpi=180)
    plt.close()


def save_model_comparison_chart(
    comparison_df: pd.DataFrame,
    output_path: Path,
) -> None:
    """Save grouped bar chart comparing Accuracy, Precision, Recall, F1, and ROC-AUC."""
    metrics_cols = ["accuracy", "precision", "recall", "f1_score", "roc_auc"]
    melted = comparison_df.melt(
        id_vars="model",
        value_vars=metrics_cols,
        var_name="Metric",
        value_name="Score",
    )
    metric_labels = {
        "accuracy": "Accuracy",
        "precision": "Precision",
        "recall": "Recall (Diabetic)",
        "f1_score": "F1-Score",
        "roc_auc": "ROC-AUC",
    }
    melted["Metric"] = melted["Metric"].map(metric_labels)

    plt.figure(figsize=(11, 5.8))
    sns.barplot(
        data=melted,
        x="model",
        y="Score",
        hue="Metric",
        palette=["#063B67", "#075B91", "#42D6D9", "#168BC0", "#8ED8F0"],
    )
    plt.ylim(0.0, 1.05)
    plt.ylabel("Score", fontsize=11)
    plt.xlabel("")
    plt.title(
        "MediMitra — Model Evaluation Metrics Comparison (Test Set)",
        fontsize=13,
        fontweight="bold",
    )
    plt.xticks(rotation=15, ha="right")
    plt.legend(title="Metric", bbox_to_anchor=(1.01, 1), loc="upper left")
    plt.grid(axis="y", alpha=0.25)
    plt.tight_layout()
    plt.savefig(output_path, dpi=180)
    plt.close()


def evaluate_saved_model(
    data_path: Path = DEFAULT_DATA_PATH,
    model_path: Path = DEFAULT_MODEL_PATH,
    results_dir: Path = DEFAULT_RESULTS_DIR,
) -> dict[str, Any]:
    """Load saved Joblib pipeline and evaluate it on the reproducible stratified test split."""
    if not data_path.exists():
        raise FileNotFoundError(f"Dataset not found at {data_path}")
    if not model_path.exists():
        raise FileNotFoundError(f"Saved model not found at {model_path}")

    df = pd.read_csv(data_path)
    X = df[FEATURE_COLUMNS]
    y = df[TARGET_COLUMN]

    _, X_test, _, y_test = train_test_split(
        X,
        y,
        test_size=0.20,
        stratify=y,
        random_state=RANDOM_STATE,
    )

    artifact = joblib.load(model_path)
    pipeline = artifact["pipeline"] if isinstance(artifact, dict) else artifact
    model_name = (
        artifact.get("model_name", "Saved Diabetes Pipeline")
        if isinstance(artifact, dict)
        else "Saved Diabetes Pipeline"
    )

    y_pred = pipeline.predict(X_test)
    y_prob = get_positive_probabilities(pipeline, X_test)
    metrics = compute_classification_metrics(y_test.to_numpy(), y_pred, y_prob)

    results_dir.mkdir(parents=True, exist_ok=True)
    summary = {
        "model_name": model_name,
        "test_samples": int(len(y_test)),
        "metrics": metrics,
    }
    (results_dir / "saved_model_evaluation.json").write_text(
        json.dumps(summary, indent=2),
        encoding="utf-8",
    )
    return summary


if __name__ == "__main__":
    report = evaluate_saved_model()
    print(json.dumps(report, indent=2))
