"""MediMitra Diabetes Risk Prediction — EDA, Preprocessing, Model Training & Selection.

Trains and compares five scikit-learn classification pipelines on the Pima Indians
Diabetes Dataset using a stratified 80/20 split, zero-imputation fitted strictly on
training data (preventing data leakage), class-imbalance handling, and reproducible seeds.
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
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

from evaluate_model import (
    DEFAULT_DATA_PATH,
    DEFAULT_MODEL_PATH,
    DEFAULT_RESULTS_DIR,
    FEATURE_COLUMNS,
    RANDOM_STATE,
    TARGET_COLUMN,
    compute_classification_metrics,
    get_positive_probabilities,
    save_confusion_matrices,
    save_model_comparison_chart,
    save_roc_curves,
)

# Medical columns where 0 represents a biologically invalid/missing measurement
ZERO_AS_MISSING_COLUMNS = [
    "Glucose",
    "BloodPressure",
    "SkinThickness",
    "Insulin",
    "BMI",
]
VALID_ZERO_COLUMNS = ["Pregnancies", "DiabetesPedigreeFunction", "Age"]


def generate_eda_visualizations(df: pd.DataFrame, eda_dir: Path) -> dict[str, Any]:
    """Generate and save all 6 exploratory data analysis visualizations."""
    eda_dir.mkdir(parents=True, exist_ok=True)
    sns.set_theme(style="whitegrid")

    # 1. Diabetes Outcome Distribution
    plt.figure(figsize=(6.8, 4.8))
    ax = sns.countplot(
        data=df,
        x=TARGET_COLUMN,
        hue=TARGET_COLUMN,
        palette={0: "#168BC0", 1: "#063B67"},
        legend=False,
    )
    ax.set_xticks([0, 1])
    ax.set_xticklabels(["Non-Diabetic (0)", "Diabetic (1)"])
    for container in ax.containers:
        ax.bar_label(container, fontsize=10, fontweight="bold")
    plt.title("Diabetes Outcome Class Distribution", fontsize=13, fontweight="bold")
    plt.xlabel("Outcome")
    plt.ylabel("Patient Count")
    plt.tight_layout()
    plt.savefig(eda_dir / "01_outcome_distribution.png", dpi=180)
    plt.close()

    # Replace invalid 0s with NaN ONLY for clean EDA plotting copies (never modifies CSV)
    df_clean_eda = df.copy()
    df_clean_eda[ZERO_AS_MISSING_COLUMNS] = df_clean_eda[ZERO_AS_MISSING_COLUMNS].replace(
        0, np.nan
    )

    # 2. Glucose Distribution
    plt.figure(figsize=(7.5, 4.8))
    sns.histplot(
        data=df_clean_eda,
        x="Glucose",
        hue=TARGET_COLUMN,
        kde=True,
        bins=26,
        palette={0: "#168BC0", 1: "#063B67"},
    )
    plt.title("Glucose Distribution by Diabetes Outcome (Zeros Excluded)", fontsize=13, fontweight="bold")
    plt.xlabel("Plasma Glucose (mg/dL)")
    plt.ylabel("Frequency")
    plt.tight_layout()
    plt.savefig(eda_dir / "02_glucose_distribution.png", dpi=180)
    plt.close()

    # 3. BMI Distribution
    plt.figure(figsize=(7.5, 4.8))
    sns.histplot(
        data=df_clean_eda,
        x="BMI",
        hue=TARGET_COLUMN,
        kde=True,
        bins=26,
        palette={0: "#42D6D9", 1: "#075B91"},
    )
    plt.title("BMI Distribution by Diabetes Outcome (Zeros Excluded)", fontsize=13, fontweight="bold")
    plt.xlabel("Body Mass Index (kg/m²)")
    plt.ylabel("Frequency")
    plt.tight_layout()
    plt.savefig(eda_dir / "03_bmi_distribution.png", dpi=180)
    plt.close()

    # 4. Age Distribution
    plt.figure(figsize=(7.5, 4.8))
    sns.histplot(
        data=df,
        x="Age",
        hue=TARGET_COLUMN,
        kde=True,
        bins=22,
        palette={0: "#8ED8F0", 1: "#063B67"},
    )
    plt.title("Age Distribution by Diabetes Outcome", fontsize=13, fontweight="bold")
    plt.xlabel("Age (years)")
    plt.ylabel("Frequency")
    plt.tight_layout()
    plt.savefig(eda_dir / "04_age_distribution.png", dpi=180)
    plt.close()

    # 5. Correlation Heatmap (using clean NaN-adjusted measurements)
    plt.figure(figsize=(9.5, 7.6))
    corr_matrix = df_clean_eda.corr(numeric_only=True)
    sns.heatmap(
        corr_matrix,
        annot=True,
        fmt=".2f",
        cmap="YlGnBu",
        linewidths=0.5,
        square=True,
    )
    plt.title("Feature Correlation Heatmap (Invalid Zeros Treated as NaN)", fontsize=13, fontweight="bold")
    plt.tight_layout()
    plt.savefig(eda_dir / "05_correlation_heatmap.png", dpi=180)
    plt.close()

    # 6. Feature Comparisons Between Outcome Classes
    fig, axes = plt.subplots(2, 4, figsize=(16, 8.2))
    axes_flat = axes.reshape(-1)
    for idx, col in enumerate(FEATURE_COLUMNS):
        ax = axes_flat[idx]
        sns.boxplot(
            data=df_clean_eda,
            x=TARGET_COLUMN,
            y=col,
            hue=TARGET_COLUMN,
            palette={0: "#8ED8F0", 1: "#168BC0"},
            legend=False,
            ax=ax,
        )
        ax.set_xticks([0, 1])
        ax.set_xticklabels(["Non-Diabetic", "Diabetic"])
        ax.set_title(col, fontsize=11, fontweight="bold")
        ax.set_xlabel("")
    fig.suptitle(
        "Feature Comparisons Between Non-Diabetic (0) and Diabetic (1) Classes",
        fontsize=14,
        fontweight="bold",
    )
    plt.tight_layout()
    plt.savefig(eda_dir / "06_feature_comparisons_by_outcome.png", dpi=180)
    plt.close()

    zero_counts = {
        col: int((df[col] == 0).sum()) for col in ZERO_AS_MISSING_COLUMNS
    }
    outcome_counts = {str(k): int(v) for k, v in df[TARGET_COLUMN].value_counts().items()}
    return {
        "rows": int(len(df)),
        "duplicates": int(df.duplicated().sum()),
        "explicit_nulls": {col: int(df[col].isna().sum()) for col in df.columns},
        "invalid_zero_counts": zero_counts,
        "outcome_counts": outcome_counts,
    }


def build_preprocessor() -> ColumnTransformer:
    """Create leakage-free preprocessing fitted strictly on training folds.

    - Converts invalid 0s in medical measurements to training-fold median.
    - Imputes valid-zero columns with standard median (safe for future nulls).
    - Scales all features with StandardScaler.
    """
    medical_zero_imputer = Pipeline(
        steps=[
            ("impute_zero_median", SimpleImputer(missing_values=0, strategy="median")),
            ("scale", StandardScaler()),
        ]
    )
    standard_numeric_pipe = Pipeline(
        steps=[
            ("impute_nan_median", SimpleImputer(strategy="median")),
            ("scale", StandardScaler()),
        ]
    )

    return ColumnTransformer(
        transformers=[
            ("medical_zero_cols", medical_zero_imputer, ZERO_AS_MISSING_COLUMNS),
            ("standard_num_cols", standard_numeric_pipe, VALID_ZERO_COLUMNS),
        ],
        remainder="drop",
    )


def build_candidate_models() -> dict[str, Pipeline]:
    """Instantiate all five requested classification pipelines with class-imbalance handling."""
    candidates = {
        "Logistic Regression": LogisticRegression(
            class_weight="balanced",
            max_iter=1000,
            random_state=RANDOM_STATE,
        ),
        "Decision Tree": DecisionTreeClassifier(
            max_depth=5,
            min_samples_leaf=8,
            class_weight="balanced",
            random_state=RANDOM_STATE,
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=300,
            max_depth=7,
            min_samples_leaf=5,
            class_weight="balanced",
            random_state=RANDOM_STATE,
        ),
        "Support Vector Machine": SVC(
            kernel="rbf",
            C=1.0,
            gamma="scale",
            class_weight="balanced",
            probability=True,
            random_state=RANDOM_STATE,
        ),
        "K-Nearest Neighbors": KNeighborsClassifier(
            n_neighbors=11,
            weights="distance",
        ),
    }

    return {
        name: Pipeline(
            steps=[
                ("preprocessor", build_preprocessor()),
                ("classifier", estimator),
            ]
        )
        for name, estimator in candidates.items()
    }


def write_evaluation_markdown(
    data_summary: dict[str, Any],
    comparison_df: pd.DataFrame,
    best_row: dict[str, Any],
    output_path: Path,
) -> None:
    """Document evaluated metrics, selection reasoning, and clinical limitations."""
    lines = [
        "# MediMitra Diabetes Risk Assessment — Model Evaluation Report",
        "",
        "## 1. Dataset & Preprocessing Summary",
        f"- **Dataset rows**: {data_summary['rows']} (Duplicates: {data_summary['duplicates']})",
        f"- **Class distribution (`Outcome`)**: Non-Diabetic (`0`) = {data_summary['outcome_counts'].get('0', 0)}, "
        f"Diabetic (`1`) = {data_summary['outcome_counts'].get('1', 0)}",
        f"- **Invalid medical zeros handled inside training-only pipeline**: {data_summary['invalid_zero_counts']}",
        "- **Train/Test split**: Stratified 80% train / 20% test (`random_state=42`)",
        "- **Imbalance handling**: `class_weight='balanced'` on Logistic Regression, Decision Tree, Random Forest, and SVM; distance weighting (`weights='distance'`) on KNN.",
        "- **Data leakage prevention**: Median zero-imputation and `StandardScaler` are encapsulated inside `sklearn.pipeline.Pipeline` and fitted strictly on training data.",
        "",
        "## 2. Held-Out Test Set Model Comparison",
        "",
        "| Model | Accuracy | Precision | Recall (Diabetic) | F1-Score | ROC-AUC | FP | FN | CV Recall (5-Fold) |",
        "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
    ]

    for _, r in comparison_df.iterrows():
        lines.append(
            f"| {r['model']} | {r['accuracy']:.4f} | {r['precision']:.4f} | "
            f"{r['recall']:.4f} | {r['f1_score']:.4f} | {r['roc_auc']:.4f} | "
            f"{int(r['fp'])} | {int(r['fn'])} | {r['cv_recall_mean']:.4f} |"
        )

    lines.extend(
        [
            "",
            "## 3. Selected Model & Rationale",
            f"- **Selected Model**: **{best_row['model']}**",
            f"- **Diabetic Recall (Test)**: `{best_row['recall']:.4f}` (missed cases FN = `{int(best_row['fn'])}`)",
            f"- **Precision / False Positives**: Precision = `{best_row['precision']:.4f}` (FP = `{int(best_row['fp'])}`)",
            f"- **F1-Score / ROC-AUC / Accuracy**: F1 = `{best_row['f1_score']:.4f}`, ROC-AUC = `{best_row['roc_auc']:.4f}`, Accuracy = `{best_row['accuracy']:.4f}`",
            f"- **Why Selected**: Rather than picking solely by accuracy, selection uses a weighted clinical screening score (`0.40*Recall + 0.30*F1 + 0.20*ROC-AUC + 0.10*Precision`) prioritizing high sensitivity (recall) for diabetic patients while keeping false positives and overall discrimination balanced.",
            "",
            "## 4. Known Limitations",
            "- The Pima Indians Diabetes Dataset contains only 768 samples from female patients of Pima Indian heritage aged 21+, so generalization to broader demographics requires external clinical validation.",
            "- Nearly half of `Insulin` (374/768) and ~30% of `SkinThickness` (227/768) entries are recorded as `0` and imputed via training medians, which reduces precision for those two features.",
            "- Outputs are screening risk probabilities intended solely for educational/preventive monitoring and **not** a medical diagnosis.",
            "",
        ]
    )

    output_path.write_text("\n".join(lines), encoding="utf-8")


def run_training_pipeline(
    data_path: Path = DEFAULT_DATA_PATH,
    model_output_path: Path = DEFAULT_MODEL_PATH,
    results_dir: Path = DEFAULT_RESULTS_DIR,
) -> dict[str, Any]:
    """Execute full EDA, training, evaluation, model selection, and Joblib export."""
    if not data_path.exists():
        raise FileNotFoundError(
            f"Dataset not found at {data_path}. Place diabetes.csv in backend/ml/data/ first."
        )

    df = pd.read_csv(data_path)
    results_dir.mkdir(parents=True, exist_ok=True)
    eda_dir = results_dir / "eda"

    data_summary = generate_eda_visualizations(df, eda_dir)

    X = df[FEATURE_COLUMNS]
    y = df[TARGET_COLUMN]

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.20,
        stratify=y,
        random_state=RANDOM_STATE,
    )

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    pipelines = build_candidate_models()

    comparison_rows: list[dict[str, Any]] = []
    roc_entries: list[dict[str, Any]] = []
    cm_entries: list[dict[str, Any]] = []
    fitted_pipelines: dict[str, Pipeline] = {}

    for name, pipe in pipelines.items():
        # Stratified 5-fold cross-validation strictly within training data
        cv_scores = cross_validate(
            pipe,
            X_train,
            y_train,
            cv=cv,
            scoring={
                "accuracy": "accuracy",
                "precision": "precision",
                "recall": "recall",
                "f1": "f1",
                "roc_auc": "roc_auc",
            },
            n_jobs=1,
        )

        # Fit preprocessing + classifier on full training split
        pipe.fit(X_train, y_train)
        fitted_pipelines[name] = pipe

        y_pred = pipe.predict(X_test)
        y_prob = get_positive_probabilities(pipe, X_test)
        test_metrics = compute_classification_metrics(y_test.to_numpy(), y_pred, y_prob)

        row = {
            "model": name,
            **test_metrics,
            "cv_recall_mean": round(float(np.mean(cv_scores["test_recall"])), 4),
            "cv_f1_mean": round(float(np.mean(cv_scores["test_f1"])), 4),
            "cv_roc_auc_mean": round(float(np.mean(cv_scores["test_roc_auc"])), 4),
            "cv_accuracy_mean": round(float(np.mean(cv_scores["test_accuracy"])), 4),
        }
        comparison_rows.append(row)

        roc_entries.append(
            {
                "name": name,
                "y_true": y_test.to_numpy(),
                "y_prob": y_prob,
                "roc_auc": test_metrics["roc_auc"],
            }
        )
        cm_entries.append(
            {
                "name": name,
                "y_true": y_test.to_numpy(),
                "y_pred": y_pred,
                "recall": test_metrics["recall"],
                "fp": test_metrics["fp"],
                "fn": test_metrics["fn"],
            }
        )

    comparison_df = pd.DataFrame(comparison_rows).sort_values(
        by=["clinical_score", "recall", "roc_auc"],
        ascending=False,
    ).reset_index(drop=True)

    best_row = comparison_df.iloc[0].to_dict()
    best_model_name = best_row["model"]
    best_pipeline = fitted_pipelines[best_model_name]

    # Save complete preprocessing + prediction pipeline via Joblib
    artifact = {
        "model_name": best_model_name,
        "pipeline": best_pipeline,
        "feature_columns": FEATURE_COLUMNS,
        "zero_as_missing_columns": ZERO_AS_MISSING_COLUMNS,
        "random_state": RANDOM_STATE,
        "test_metrics": best_row,
    }
    joblib.dump(artifact, model_output_path)

    # Save comparison CSV, JSON, charts, and markdown report
    comparison_df.to_csv(results_dir / "model_comparison.csv", index=False)
    (results_dir / "model_comparison.json").write_text(
        json.dumps(
            {
                "dataset_summary": data_summary,
                "selected_model": best_row,
                "models": comparison_rows,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    save_roc_curves(roc_entries, results_dir / "roc_curves.png")
    save_confusion_matrices(cm_entries, results_dir / "confusion_matrices.png")
    save_model_comparison_chart(comparison_df, results_dir / "model_comparison.png")
    write_evaluation_markdown(
        data_summary,
        comparison_df,
        best_row,
        results_dir / "evaluation_report.md",
    )

    return {
        "data_summary": data_summary,
        "comparison": comparison_df.to_dict(orient="records"),
        "selected_model": best_row,
        "model_path": str(model_output_path),
    }


if __name__ == "__main__":
    summary = run_training_pipeline()
    print("=== MediMitra Model Comparison (Sorted by Clinical Score) ===")
    print(pd.DataFrame(summary["comparison"]).to_string(index=False))
    print("\nSelected Best Model:", summary["selected_model"]["model"])
    print("Saved Pipeline To:", summary["model_path"])
