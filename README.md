# MediMitra – Explainable AI-Based Diabetes Risk Assessment and Patient Health Monitoring System

> **Educational & Preventive Screening Disclaimer:** MediMitra is an academic **educational diabetes risk-screening prototype** and patient health monitoring application. It is **not** clinically validated, does **not** constitute a medical diagnosis, and should **not** be used as a substitute for professional medical evaluation.

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Objectives](#3-objectives)
4. [Key Features](#4-key-features)
5. [Technology Stack](#5-technology-stack)
6. [Project Folder Structure](#6-project-folder-structure)
7. [Installation Instructions](#7-installation-instructions)
8. [Backend and Frontend Startup Commands](#8-backend-and-frontend-startup-commands)
9. [API Endpoint Summary](#9-api-endpoint-summary)
10. [Dataset Information](#10-dataset-information)
11. [ML Model Training & Evaluation Methodology](#11-ml-model-training--evaluation-methodology)
12. [SHAP Explainability](#12-shap-explainability)
13. [Testing Results](#13-testing-results)
14. [Limitations & Future Enhancements](#14-limitations--future-enhancements)
15. [Documentation Suite](#15-documentation-suite)

---

## 1. Project Overview

**MediMitra** is a full-stack healthcare web application integrating **React.js + Vite**, **Python Flask**, **SQLite (SQLAlchemy ORM)**, **Scikit-Learn**, and **SHAP (SHapley Additive exPlanations)** to provide transparent, patient-friendly diabetes risk screening and longitudinal health record monitoring.

Unlike opaque "black-box" risk calculators, MediMitra pairs every machine learning prediction with an **exact individual SHAP probability explanation**, highlighting how each submitted measurement (such as Glucose, BMI, Age, and Diabetes Pedigree Function) shifted the model's statistical risk estimate relative to the training baseline.

---

## 2. Problem Statement

Conventional screening tools and standalone machine learning prototypes often suffer from three gaps:
1. **Lack of Transparency:** Returning only a binary risk label or score leaves users unable to understand *why* a model produced its output.
2. **Data Leakage & Metric Bias:** Selecting models solely on overall accuracy on imbalanced medical datasets can hide high false-negative rates (missed diabetic cases), while fitting imputers or scalers before train–test splitting leaks test statistics.
3. **Disconnected Patient Workflows:** Academic ML scripts frequently lack secure authentication, per-patient history persistence, input validation, and an accessible medical UI.

MediMitra addresses these gaps by unifying a validated healthcare portal, patient-isolated SQLite storage, leakage-free ML pipelines, and real-time SHAP explainability.

---

## 3. Objectives

- Build a clean, responsive healthcare portal (deep navy `#063B67`, ocean blue `#075B91`, icy blue `#E6F5FC`, cyan `#42D6D9`, and white `#FFFFFF`).
- Provide secure patient registration, login (`Werkzeug` password hashing + `itsdangerous` Bearer tokens), and patient-isolated assessment history in SQLite.
- Train and compare five Scikit-Learn classifiers on the Pima Indians Diabetes Dataset using leakage-free training-only preprocessing and a clinical screening evaluation score prioritizing diabetic recall alongside F1, ROC-AUC, and precision.
- Integrate **SHAP `ExactExplainer`** over the complete saved pipeline to provide both global importance analysis and real-time individual prediction breakdowns in plain language.

---

## 4. Key Features

- **Healthcare Portal & Patient Dashboard:** Public home/features/about views, registration/login flows, overview metrics, 3-step progress / 2-section 8-feature risk assessment form, prediction results screen, and searchable/filterable health history.
- **Secure Patient Authentication & Data Protection:** Password hashing, regex/range input validation, Bearer token TTL (`24 hours` default, `7 days` with Remember Me), and strict ownership checks preventing cross-patient access.
- **Real-Time ML Risk Screening (`POST /api/predict`):** Validates all 8 clinical metrics and runs the saved **Random Forest** pipeline (`backend/ml/diabetes_model.pkl`).
- **SHAP Individual Explainability (`POST /api/explain` & `GET /api/assessments/<id>/explain`):** Computes exact Shapley values on the probability scale (`predict_proba[:, 1]`), separating positive (risk-increasing) and negative (risk-decreasing) statistical contributions with non-technical explanations.
- **Persistent Assessment History (`POST/GET/DELETE /api/assessments`):** Stores each assessment, ML prediction, and timestamp in SQLite (`backend/database/medimitra.db`).

---

## 5. Technology Stack

| Layer | Technologies & Exact Observed Versions |
| :--- | :--- |
| **Frontend** | React `^18.3.1`, React DOM `^18.3.1`, Vite `^6.0.3` (resolved `6.4.6`; Rollup WASM override `@rollup/wasm-node`), `lucide-react` `^0.469.0`, CSS3 |
| **Backend API** | Python Flask `3.1.0`, Flask-CORS `5.0.1`, Flask-SQLAlchemy `3.1.1`, SQLAlchemy `2.0.40`, Werkzeug `3.1.3`, `itsdangerous` `2.2.0`, `python-dotenv` `1.0.1` |
| **Database** | SQLite (`backend/database/medimitra.db`) |
| **Machine Learning** | Scikit-Learn `1.8.0`, Pandas `3.1.2`, NumPy `2.5.5`, Joblib `1.6.0`, Matplotlib, Seaborn |
| **Explainable AI** | SHAP `0.54.1` (`shap.ExactExplainer`) |

---

## 6. Project Folder Structure

```text
MediMithra/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── README.md
├── PROJECT_REPORT.md
├── ARCHITECTURE_DIAGRAMS.md
├── API_DOCUMENTATION.md
├── USER_GUIDE.md
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── App.css
│   ├── services/
│   │   └── api.js
│   ├── styles/
│   │   ├── global.css
│   │   └── variables.css
│   └── components/
│       ├── Navbar.jsx / Navbar.css
│       ├── Hero.jsx / Hero.css
│       ├── Features.jsx / Features.css
│       ├── About.jsx / About.css
│       ├── Footer.jsx / Footer.css
│       ├── LoginPage.jsx / LoginModal.jsx / LoginModal.css
│       ├── RegisterPage.jsx / AuthPages.css
│       ├── Dashboard.jsx / Dashboard.css
│       ├── RiskAssessmentPage.jsx / RiskAssessmentPage.css
│       ├── RiskAssessmentResultsPage.jsx / RiskAssessmentResultsPage.css
│       └── HealthHistoryPage.jsx / HealthHistoryPage.css
└── backend/
    ├── .env.example
    ├── app.py
    ├── config.py
    ├── models.py
    ├── requirements.txt
    ├── database/
    │   └── medimitra.db
    ├── tests/
    │   └── test_api.py
    └── ml/
        ├── __init__.py
        ├── data/
        │   └── diabetes.csv
        ├── notebooks/
        │   └── diabetes_eda_and_modeling.ipynb
        ├── train_model.py
        ├── evaluate_model.py
        ├── shap_explainer.py
        ├── diabetes_model.pkl
        ├── requirements_ml.txt
        └── evaluation_results/
            ├── confusion_matrices.png
            ├── evaluation_report.md
            ├── model_comparison.csv
            ├── model_comparison.json
            ├── model_comparison.png
            ├── roc_curves.png
            ├── saved_model_evaluation.json
            ├── eda/
            │   ├── 01_outcome_distribution.png
            │   ├── 02_glucose_distribution.png
            │   ├── 03_bmi_distribution.png
            │   ├── 04_age_distribution.png
            │   ├── 05_correlation_heatmap.png
            │   └── 06_feature_comparisons_by_outcome.png
            └── shap/
                ├── shap_feature_importance.png
                ├── shap_global_importance.json
                ├── shap_individual_waterfall.png
                └── shap_summary_beeswarm.png
```

---

## 7. Installation Instructions

### Prerequisites
- **Node.js** (v18+) and **npm**
- **Python** (3.11+ recommended)

### 7.1 Backend Setup (Windows PowerShell)

1. Navigate to `backend/` and create/activate a virtual environment:
   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```
2. Install **both** the backend runtime dependencies ([backend/requirements.txt](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/requirements.txt)) and ML visualization dependencies ([backend/ml/requirements_ml.txt](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/requirements_ml.txt)):
   ```powershell
   pip install -r requirements.txt -r ml\requirements_ml.txt
   ```
   > **Why both files are required:** `backend/app.py` imports `DiabetesShapExplainer` from `ml/shap_explainer.py`, which imports `matplotlib` (listed in `ml/requirements_ml.txt` rather than `requirements.txt`).
   >
   > **Windows Application Control Note:** On locked-down Windows environments where native DLLs are restricted, SQLAlchemy can be installed in pure-Python mode using `$env:DISABLE_SQLALCHEMY_CEXT="1"; pip install --no-binary sqlalchemy SQLAlchemy==2.0.40`. Similarly, MediMitra uses `shap.ExactExplainer` (pure Python) to avoid C-extension DLL dependency issues.
3. Configure environment variables by copying [backend/.env.example](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/.env.example) to `backend/.env` and setting a persistent `SECRET_KEY` (as well as `PORT=5000`, `FLASK_DEBUG=true`, and `FRONTEND_ORIGINS`).
   > **Token Persistence Note:** If `SECRET_KEY` is omitted from `backend/.env`, `Config` falls back to generating an ephemeral `secrets.token_hex(32)` per startup, which invalidates previously issued Bearer tokens on server restart.
4. *(Optional — `backend/ml/data/diabetes.csv`, `diabetes_model.pkl`, and evaluation/SHAP artifacts are already present)* Re-run ML training, evaluation, or SHAP plot generation:
   ```powershell
   python ml\train_model.py
   python ml\evaluate_model.py
   python ml\shap_explainer.py
   ```

### 7.2 Frontend Setup

From the project root directory (`MediMithra/`):
```powershell
npm install
```
> **Note:** [package.json](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/package.json) includes a Rollup WebAssembly override (`"rollup": "npm:@rollup/wasm-node@^4.70.0"`) so Vite builds reliably even on Windows systems blocking native Rollup binaries.

---

## 8. Backend and Frontend Startup Commands

Open **two terminals** from the project root:

**Terminal 1 — Start Flask Backend (`http://127.0.0.1:5000`):**
```powershell
cd backend
.\venv\Scripts\python.exe app.py
```

**Terminal 2 — Start React + Vite Frontend (`http://localhost:5173`):**
```powershell
npm run dev
```

Then open **`http://localhost:5173`** in your browser. Verify the backend is healthy by checking `http://127.0.0.1:5000/api/health`.

---

## 9. API Endpoint Summary

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Reports service, SQLite DB, ML model, and SHAP status |
| `POST` | `/api/auth/register` | Public | Registers a patient account with validation & duplicate check |
| `POST` | `/api/auth/login` | Public | Authenticates patient and returns Bearer token + profile |
| `GET` | `/api/profile` | Bearer | Returns authenticated patient profile |
| `POST` | `/api/predict` | Public | Runs saved Random Forest pipeline on 8 inputs |
| `POST` | `/api/explain` | Public | Computes exact SHAP individual feature contributions |
| `POST` | `/api/assessments` | Bearer | Saves validated inputs & ML prediction to SQLite |
| `GET` | `/api/assessments` | Bearer | Lists authenticated patient's saved assessments |
| `GET` | `/api/assessments/<id>` | Bearer | Fetches one owned assessment record |
| `GET` | `/api/assessments/<id>/explain` | Bearer | Computes SHAP explanation for an owned assessment |
| `DELETE` | `/api/assessments/<id>` | Bearer | Deletes an owned assessment record |

Full schemas, validation ranges, and JSON payloads are documented in [API_DOCUMENTATION.md](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/API_DOCUMENTATION.md).

---

## 10. Dataset Information

- **Source File:** [backend/ml/data/diabetes.csv](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/data/diabetes.csv) (Pima Indians Diabetes Dataset)
- **Records:** `768` rows, `0` duplicate rows, `0` explicit `NaN` values
- **Features (8):** `Pregnancies`, `Glucose`, `BloodPressure`, `SkinThickness`, `Insulin`, `BMI`, `DiabetesPedigreeFunction`, `Age`
- **Target (`Outcome`):**
  - `0` (Non-Diabetic): `500` samples (`65.10%`)
  - `1` (Diabetic): `268` samples (`34.90%`)
- **Invalid Medical Zero Values Detected:** `Glucose`: `5`, `BloodPressure`: `35`, `SkinThickness`: `227`, `Insulin`: `374`, `BMI`: `11`
- **EDA Charts:** Saved in `backend/ml/evaluation_results/eda/` (`01_outcome_distribution.png` through `06_feature_comparisons_by_outcome.png`).

---

## 11. ML Model Training & Evaluation Methodology

- **Split & Leakage Prevention:** Stratified `80/20` train–test split (`614` train / `154` test, `random_state=42`) with `StratifiedKFold(n_splits=5, shuffle=True, random_state=42)` cross-validation. Median zero-imputation (`SimpleImputer(missing_values=0, strategy='median')`) and `StandardScaler()` are enclosed inside `sklearn.pipeline.Pipeline` via `ColumnTransformer` and fitted **strictly on training data**.
- **Interactive Notebook:** An exploratory and modeling walkthrough notebook is available at [diabetes_eda_and_modeling.ipynb](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/notebooks/diabetes_eda_and_modeling.ipynb).
- **Class Imbalance Handling:** `class_weight="balanced"` for Logistic Regression, Decision Tree, Random Forest, and SVM; `weights="distance"` for KNN.
- **Model Selection Criterion:** Weighted screening score prioritizing diabetic sensitivity while balancing precision and ranking discrimination:
  `Clinical Score = 0.40 * Recall + 0.30 * F1 + 0.20 * ROC-AUC + 0.10 * Precision`

### Actual Held-Out Test Set & Cross-Validation Results (`n = 154`)

| Model | Accuracy | Precision | Recall (Diabetic) | F1-Score | ROC-AUC | Specificity | Clinical Score | TP / TN / FP / FN | CV Accuracy | CV Recall | CV F1 | CV ROC-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Random Forest (Selected)** | **0.7338** | **0.6000** | **0.7222** | **0.6555** | **0.8228** | **0.7400** | **0.7101** | **39 / 74 / 26 / 15** | **0.7720** | **0.7148** | **0.6862** | **0.8353** |
| Support Vector Machine | 0.7273 | 0.5909 | 0.7222 | 0.6500 | 0.8139 | 0.7300 | 0.7058 | 39 / 73 / 27 / 15 | 0.7605 | 0.7617 | 0.6902 | 0.8371 |
| Logistic Regression | 0.7338 | 0.6032 | 0.7037 | 0.6496 | 0.8126 | 0.7500 | 0.6992 | 38 / 75 / 25 / 16 | 0.7622 | 0.7010 | 0.6724 | 0.8444 |
| Decision Tree | 0.7273 | 0.6000 | 0.6667 | 0.6316 | 0.7935 | 0.7600 | 0.6748 | 36 / 76 / 24 / 18 | 0.7019 | 0.7481 | 0.6375 | 0.7709 |
| K-Nearest Neighbors | 0.7338 | 0.6327 | 0.5741 | 0.6019 | 0.7944 | 0.8200 | 0.6324 | 31 / 82 / 18 / 23 | 0.7590 | 0.5704 | 0.6224 | 0.8243 |

**Why Random Forest Was Selected:** It achieved the highest **ROC-AUC (`0.8228`)**, highest **F1-score (`0.6555`)**, highest **Clinical Score (`0.7101`)**, and tied for highest **Diabetic Recall (`0.7222`, catching 39 of 54 positive test cases)** while producing fewer false positives (`26`) than SVM (`27`). Saved as [backend/ml/diabetes_model.pkl](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/diabetes_model.pkl).

---

## 12. SHAP Explainability

- **Explainer:** `shap.ExactExplainer` applied to `pipeline.predict_proba(X)[:, 1]` in [backend/ml/shap_explainer.py](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/shap_explainer.py).
- **Background Reference:** `80` training rows sampled exclusively from `X_train` (`random_state=42`) -> baseline probability expectation `0.3826` (`38.26%`).
- **Global Feature Importance (`mean |SHAP|` across 154 held-out test records):**

| Rank | Feature | Mean \|SHAP Value\| |
| :---: | :--- | :---: |
| 1 | `Glucose` | `0.1271` |
| 2 | `BMI` | `0.0717` |
| 3 | `Age` | `0.0564` |
| 4 | `DiabetesPedigreeFunction` | `0.0348` |
| 5 | `Insulin` | `0.0311` |
| 6 | `Pregnancies` | `0.0233` |
| 7 | `SkinThickness` | `0.0213` |
| 8 | `BloodPressure` | `0.0112` |

Generated plots in `backend/ml/evaluation_results/shap/`:
- [shap_feature_importance.png](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/evaluation_results/shap/shap_feature_importance.png)
- [shap_summary_beeswarm.png](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/evaluation_results/shap/shap_summary_beeswarm.png)
- [shap_individual_waterfall.png](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/evaluation_results/shap/shap_individual_waterfall.png)

---

## 13. Testing Results

| Verification Check | Command / Scope | Observed Result |
| :--- | :--- | :--- |
| **Backend Automated API & Security Test Suite** | `.\backend\venv\Scripts\python.exe -m unittest backend\tests\test_api.py -v` | **Passed (`7 / 7` tests in `2.963s`)** — covers `/api/health`, PascalCase/camelCase `/api/predict`, validation & range rejection (`400`), registration/duplicate email (`409`), login/Bearer token auth, cross-patient record isolation (`404`), SQLite persistence, and SHAP `/api/explain` + `/api/assessments/<id>/explain`. |
| **Frontend Production Build** | `npm run build` | **Passed (`built in 2.92s`)** — `1601` modules bundled cleanly (`dist/index.html`, CSS, JS) with zero build errors. |

---

## 14. Limitations & Future Enhancements

### Current Dataset, Model & Security Limitations
- **Dataset Scope & Sample Variance:** Trained solely on the **Pima Indians Diabetes Dataset** (`768` female patients aged 21+ of Pima Indian heritage; `154` held-out test rows containing `54` diabetic positives), limiting demographic generalization and making held-out evaluation sensitive to small-sample variance without external clinical validation.
- **High Missing-as-Zero Rates:** Zero placeholders in original columns (`Insulin`: `374/768`, `SkinThickness`: `227/768`) require training-median imputation, reducing certainty for those two inputs.
- **Uncalibrated Balanced Probabilities:** Using `class_weight="balanced"` optimizes screening sensitivity without post-hoc calibration (e.g., isotonic calibration), so baseline expected probability (`0.3826`) differs slightly from raw dataset prevalence (`34.90%`).
- **Prototype Security & UI Scope:** `POST /api/predict` and `POST /api/explain` are public (unauthenticated) endpoints without rate limiting in this prototype, CORS uses `supports_credentials=False` with Bearer tokens stored in client `sessionStorage`/`localStorage`, and email-based password reset is not configured.
- **Non-Diagnostic Screening Use:** Outputs are strictly for **educational risk screening**, not clinical diagnosis or treatment decisions.

### Future Enhancements
- External validation and calibration across multi-ethnic clinical datasets including HbA1c and fasting glucose cohorts.
- Trend analytics and longitudinal risk charts across a patient's assessment history.
- Exportable PDF clinical screening summaries and clinician review workflows.
- Password reset via email verification and refresh-token rotation.

---

## 15. Documentation Suite

- [PROJECT_REPORT.md](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/PROJECT_REPORT.md) — Complete BTech CSE Academic Project Report
- [ARCHITECTURE_DIAGRAMS.md](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/ARCHITECTURE_DIAGRAMS.md) — Mermaid Diagrams for Architecture, Sequences, ML, SHAP, and Database
- [API_DOCUMENTATION.md](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/API_DOCUMENTATION.md) — Complete REST API Reference
- [USER_GUIDE.md](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/USER_GUIDE.md) — End-User Patient Walkthrough
- [evaluation_report.md](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/evaluation_results/evaluation_report.md) — ML Evaluation Summary
