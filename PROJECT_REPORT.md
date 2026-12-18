# MediMitra – Explainable AI-Based Diabetes Risk Assessment and Patient Health Monitoring System

## Technical Project Report (BTech Computer Science & Engineering)

> **Educational & Non-Clinical Disclaimer:** MediMitra is developed strictly as an **educational Explainable AI (XAI) diabetes risk-screening prototype** and patient monitoring application. It is not a clinically validated medical device and must **not** be used for medical diagnosis, clinical decision-making, or treatment prescription.

---

## Abstract

Early risk awareness is a critical pillar of preventive healthcare, yet many machine learning screening prototypes operate as opaque "black boxes" without explaining how individual patient metrics shape risk estimates or providing persistent patient monitoring tools. **MediMitra** is an integrated full-stack web application designed to bridge predictive machine learning, Explainable AI (XAI), and modern patient portal engineering. Built using **React.js (Vite)** on the frontend, **Python Flask** and **SQLite (SQLAlchemy ORM)** on the backend, **Scikit-Learn** for supervised classification, and **SHAP (`ExactExplainer`)** for transparent feature attribution, MediMitra allows patients to register securely, log clinical screening inputs, receive real-time risk estimates, review historical records isolated per account, and inspect plain-language explanations showing which metrics increased or decreased the statistical risk score.

Five machine learning algorithms—**Logistic Regression**, **Decision Tree**, **Random Forest**, **Support Vector Machine (SVM)**, and **K-Nearest Neighbors (KNN)**—were trained on the **Pima Indians Diabetes Dataset** (`768` samples, `8` features) using an `80/20` stratified split (`614` train / `154` test) with strict training-only median imputation for invalid medical zeros and feature standardization inside Scikit-Learn `Pipeline` objects. Prioritizing diabetic-class recall alongside F1-score, ROC-AUC, and precision via a weighted clinical screening score (`0.7101`), **Random Forest** was selected (`Recall = 0.7222`, `ROC-AUC = 0.8228`, `F1 = 0.6555`, `Accuracy = 0.7338`, `Precision = 0.6000`). Integrated **SHAP `ExactExplainer`** analysis computes both global feature importance (`Glucose` mean `|SHAP| = 0.1271`, `BMI = 0.0717`, `Age = 0.0564`) and real-time individual contributions translated into patient-accessible statistical descriptions. Automated backend unit tests (`7/7` passing) and production frontend builds verify end-to-end correctness and patient data isolation.

---

## 1. Introduction

Type 2 diabetes mellitus develops progressively, often remaining asymptomatic during early stages when lifestyle and preventive monitoring interventions are most effective. Machine learning models trained on accessible biometric and laboratory attributes (such as plasma glucose, body mass index, blood pressure, age, and family pedigree) can support educational risk screening. However, deploying predictive models in patient-facing applications raises two fundamental engineering challenges:

1. **Interpretability:** Patients and reviewers require understandable explanations rather than unexplained risk labels or percentages.
2. **System Integrity:** A reliable healthcare monitoring prototype requires rigorous data-leakage prevention in its ML pipeline, input validation against physiologically invalid values, authenticated patient-isolated storage, and responsive UI feedback.

**MediMitra** combines clean medical UI design with a modular Flask REST backend, leakage-free Scikit-Learn pipeline execution, SQLite persistence, and SHAP probability-scale explanations to demonstrate an end-to-end Explainable AI health monitoring architecture.

---

## 2. Problem Statement

Existing student prototypes and traditional diabetes risk calculators commonly exhibit one or more of the following deficiencies:
- **Black-Box Predictions:** Returning only a predicted class or probability without explaining which measurements drove the risk score.
- **Data Leakage & Biased Model Selection:** Applying scaling or zero-imputation across the entire dataset prior to train–test splitting, or selecting classifiers solely by raw accuracy on imbalanced health datasets where missed diabetic cases (`False Negatives`) carry high risk.
- **Siloed Architecture:** Lack of persistent authenticated patient accounts, historical assessment tracking, or per-user authorization controls.

MediMitra solves these problems by providing an end-to-end authenticated web portal backed by a leakage-free Joblib ML pipeline, clinical-score-driven model selection, SQLite per-patient storage, and exact SHAP attribution.

---

## 3. Existing System and Proposed System

### 3.1 Limitations of Typical Existing Prototypes
- Static web calculators with hardcoded threshold formulas or unvalidated client-side estimates.
- Notebook-only ML models that do not persist patient screening records or expose production REST APIs.
- Absence of per-feature explanations for individual predictions.

### 3.2 Advantages of the Proposed MediMitra System
- **Live Full-Stack Integration:** React 18 SPA communicates with a structured Flask REST API (`11` endpoints) backed by SQLite via SQLAlchemy ORM.
- **Zero-Leakage ML Pipeline:** Median imputation of invalid zeros (`Glucose`, `BloodPressure`, `SkinThickness`, `Insulin`, `BMI`) and `StandardScaler` normalization are encapsulated inside `sklearn.pipeline.Pipeline` (`ColumnTransformer`) fitted strictly on training data.
- **Clinical Sensitivity Focus:** Models are compared on `Recall`, `F1-Score`, `ROC-AUC`, `Precision`, `Specificity`, and confusion matrix errors (`FP`, `FN`) rather than accuracy alone.
- **Integrated XAI:** Real-time **SHAP `ExactExplainer`** decomposes every individual prediction into baseline probability (`38.26%`) plus exact positive and negative percentage-point contributions.
- **Privacy & Security:** Passwords are salted and hashed with Werkzeug (`generate_password_hash`), API routes enforce `itsdangerous` signed Bearer tokens, and assessment endpoints enforce strict `user_id` ownership verification.

---

## 4. Objectives and Scope

### 4.1 Objectives
1. Design and build a responsive healthcare portal in React.js + Vite following a cohesive ocean-blue, icy-blue, cyan, and white design theme.
2. Implement authenticated patient registration, login, profile viewing, and persistent assessment history using Python Flask, SQLAlchemy, and SQLite.
3. Perform exploratory data analysis (EDA), leakage-free preprocessing, and comparative evaluation across 5 ML classifiers on the Pima Indians Diabetes Dataset.
4. Expose `/api/predict` and `/api/explain` REST endpoints powered by the saved Joblib pipeline (`diabetes_model.pkl`) and `shap.ExactExplainer`.
5. Verify system reliability, validation enforcement, and cross-patient isolation through automated backend unit tests and frontend build verification.

### 4.2 Scope
- **Included:** Patient account management, 8-feature diabetes screening assessment, saved Random Forest risk inference, SHAP individual & global explanations, searchable patient assessment history, and comprehensive automated/build verification.
- **Excluded (Out of Scope):** Clinical trials or hospital EHR/HL7 FHIR integration, medical diagnosis/treatment recommendations, email password-reset delivery, and real-time wearable IoT telemetry.

---

## 5. System Requirements

### 5.1 Software Requirements
- **Operating System:** Windows 10/11 (tested on Windows with PowerShell; portable to Linux/macOS)
- **Frontend Runtime & Packages:** Node.js (v18+), npm, React `^18.3.1`, React DOM `^18.3.1`, Vite `^6.0.3` (resolved `6.4.6`; Rollup WASM override `@rollup/wasm-node`), `lucide-react` `^0.469.0`
- **Backend Runtime & Packages:** Python 3.11+, Flask `3.1.0`, Flask-SQLAlchemy `3.1.1`, SQLAlchemy `2.0.40`, Flask-CORS `5.0.1`, Werkzeug `3.1.3`, `itsdangerous` `2.2.0`, `python-dotenv` `1.0.1`
- **ML & XAI Libraries:** Scikit-Learn `1.8.0`, Pandas `3.1.2`, NumPy `2.5.5`, Joblib `1.6.0`, SHAP `0.54.1`, Matplotlib, Seaborn
- **Database:** SQLite 3 (embedded file `backend/database/medimitra.db`)
- **Browser:** Modern desktop/mobile browser (Chrome, Edge, Firefox)

### 5.2 Hardware Requirements (Minimum Recommended)
- **Processor:** Dual-core 64-bit CPU (x64)
- **Memory (RAM):** 8 GB RAM (for smooth concurrent Vite dev server, Flask server, and exact SHAP inference)
- **Storage:** 1 GB free disk space (dependencies, virtual environment, dataset, and generated evaluation charts)

---

## 6. System Architecture

For dedicated diagram views, see [ARCHITECTURE_DIAGRAMS.md](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/ARCHITECTURE_DIAGRAMS.md).

### 6.1 Overall Three-Tier System Architecture

```mermaid
flowchart TB
    subgraph Client["Presentation Tier: React 18 + Vite SPA (localhost:5173)"]
        UI_Public["Public Pages: Navbar, Hero, Features, About, Footer"]
        UI_Auth["Authentication: LoginPage, RegisterPage"]
        UI_Portal["Patient Portal: Dashboard, RiskAssessmentPage, RiskAssessmentResultsPage, HealthHistoryPage"]
        API_Svc["API Client (src/services/api.js)\nBearer Token Storage (sessionStorage / localStorage)"]
        UI_Public --> API_Svc
        UI_Auth --> API_Svc
        UI_Portal --> API_Svc
    end

    subgraph Server["Application & AI Tier: Python Flask API (127.0.0.1:5000)"]
        Flask_Routes["Flask REST Endpoints (backend/app.py)\nCORS + Input Validation + Error Handling"]
        Auth_Guard["Token Security (itsdangerous URLSafeTimedSerializer)\nPassword Hashing (Werkzeug)"]
        ML_Engine["ML Inference Service\nSaved Joblib Pipeline (backend/ml/diabetes_model.pkl)"]
        SHAP_Engine["SHAP XAI Service (backend/ml/shap_explainer.py)\nshap.ExactExplainer on Probability Scale"]
        ORM_Layer["SQLAlchemy ORM Models (backend/models.py)\nUser & HealthAssessment"]

        Flask_Routes --> Auth_Guard
        Flask_Routes --> ML_Engine
        Flask_Routes --> SHAP_Engine
        Flask_Routes --> ORM_Layer
    end

    subgraph Data["Data & Artifact Tier"]
        SQLite_DB[("SQLite Database\nbackend/database/medimitra.db")]
        Dataset_CSV[("Pima Indians Diabetes Dataset\nbackend/ml/data/diabetes.csv")]
    end

    API_Svc -- "HTTP / JSON + Bearer Token" --> Flask_Routes
    ORM_Layer -- "Parameterized SQL" --> SQLite_DB
    Dataset_CSV -. "Training Split & Background (n=80)" .-> SHAP_Engine
    Dataset_CSV -. "Stratified 80/20 Training" .-> ML_Engine
```

### 6.2 End-to-End Frontend–Backend Communication Flow

```mermaid
sequenceDiagram
    actor Patient
    participant React as "React Frontend (Vite)"
    participant Flask as "Flask Backend (app.py)"
    participant DB as "SQLite (medimitra.db)"
    participant ML as "Random Forest Pipeline"
    participant SHAP as "DiabetesShapExplainer"

    Patient->>React: Register / Log In
    React->>Flask: POST /api/auth/login
    Flask->>DB: Lookup User & verify Werkzeug hash
    Flask-->>React: 200 OK {token, user}

    Patient->>React: Submit 8-Feature Assessment
    React->>Flask: 1. POST /api/predict (8 features)
    Flask->>ML: predict() & predict_proba()
    Flask-->>React: 200 OK {predictedClass, probability, disclaimer}

    React->>Flask: 2. POST /api/explain (8 features)
    Flask->>SHAP: explain_instance(cleaned_inputs)
    Flask-->>React: 200 OK {explanation}

    React->>Flask: 3. POST /api/assessments (Bearer token + 8 features)
    Flask->>ML: run_ml_prediction()
    Flask->>DB: INSERT HealthAssessment
    Flask-->>React: 201 Created {assessment}

    React-->>Patient: Render Prediction + SHAP Insights
```

---

## 7. Module Descriptions

1. **Public & Authentication UI (`Navbar`, `Hero`, `Features`, `About`, `Footer`, `LoginPage`, `RegisterPage`):** Responsive landing portal and validated registration/login views (`src/components/`).
2. **Patient Portal UI (`Dashboard`, `RiskAssessmentPage`, `RiskAssessmentResultsPage`, `HealthHistoryPage`):** Authenticated clinical workspace featuring patient metrics cards, a 3-step progress / 2-section 8-feature form, live prediction & SHAP breakdown cards, and searchable/filterable assessment history (`src/components/`).
3. **API Client & Token Manager (`src/services/api.js`):** Centralizes `fetch` requests against `http://127.0.0.1:5000/api`, automatically injects `Authorization: Bearer <token>`, supports `sessionStorage` or `localStorage` ("Remember Me"), and propagates field-level validation errors.
4. **Flask REST & Security Backend (`backend/app.py`, `backend/config.py`):** Exposes `11` REST endpoints, applies `CORS`, validates JSON bodies and clinical input ranges via `parse_number()` and `validate_assessment_payload()`, signs Bearer tokens (`24h` default / `7d` Remember Me), and verifies user ownership on every history/explanation lookup.
5. **Database Layer (`backend/models.py`):** Defines `User` (`users`) and `HealthAssessment` (`health_assessments`) SQLAlchemy models with cascade deletion and DTO serializers (`to_dict()`).
6. **ML Training & Evaluation Module (`backend/ml/train_model.py`, `evaluate_model.py`):** Automates EDA visualization generation, stratified splitting, 5-model training & 5-fold cross-validation, held-out test evaluation, model selection, and Joblib serialization (`diabetes_model.pkl`).
7. **SHAP Explainability Module (`backend/ml/shap_explainer.py`):** Wraps the loaded Joblib pipeline with `shap.ExactExplainer` using an `80`-row training-split background sample (`random_state=42`) to compute exact probability-scale attributions, plain-language statistical summaries, and global evaluation visualizations.

---

## 8. Dataset Description

MediMitra uses the **Pima Indians Diabetes Dataset** stored at [backend/ml/data/diabetes.csv](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/data/diabetes.csv):
- **Total Records:** `768` rows
- **Duplicate Rows:** `0`
- **Explicit Null (`NaN`) Values:** `0`
- **Target Variable (`Outcome`):**
  - Class `0` (Non-Diabetic): `500` records (`65.10%`)
  - Class `1` (Diabetic): `268` records (`34.90%`)

### Input Features & Observed Invalid Medical Zeros

| Feature | Description | Unit | Count of `0` Values | Biological Validity of `0` |
| :--- | :--- | :---: | :---: | :--- |
| `Pregnancies` | Number of times pregnant | Count | Valid (`0` permitted) | Valid (`0` pregnancies is normal; in `VALID_ZERO_COLUMNS`) |
| `Glucose` | 2-hour plasma glucose concentration | mg/dL | `5` | Invalid (imputed in pipeline) |
| `BloodPressure` | Diastolic blood pressure | mmHg | `35` | Invalid (imputed in pipeline) |
| `SkinThickness` | Triceps skin fold thickness | mm | `227` | Invalid (imputed in pipeline) |
| `Insulin` | 2-hour serum insulin | µU/mL | `374` | Invalid (imputed in pipeline) |
| `BMI` | Body mass index ($\text{weight}/\text{height}^2$) | kg/m² | `11` | Invalid (imputed in pipeline) |
| `DiabetesPedigreeFunction` | Family history risk score | Score | `0` | Valid continuous positive metric |
| `Age` | Age in completed years | Years | `0` | Valid positive integer |

Exploratory visualizations are stored in `backend/ml/evaluation_results/eda/`: `01_outcome_distribution.png`, `02_glucose_distribution.png`, `03_bmi_distribution.png`, `04_age_distribution.png`, `05_correlation_heatmap.png`, and `06_feature_comparisons_by_outcome.png`.

---

## 9. Data Preprocessing & Data Leakage Prevention

To prevent test-set statistics from leaking into feature imputation or scaling:
1. **Stratified Split First:** Before any transformation, the dataset is partitioned into **80% Training (`614` rows)** and **20% Held-Out Test (`154` rows)** using `train_test_split(..., stratify=y, random_state=42)`.
2. **Column-Specific Pipeline (`ColumnTransformer`):**
   - **Zero-Invalid Clinical Features** (`Glucose`, `BloodPressure`, `SkinThickness`, `Insulin`, `BMI`): `SimpleImputer(missing_values=0, strategy='median')` followed by `StandardScaler()`.
   - **Zero-Valid Features** (`Pregnancies`, `DiabetesPedigreeFunction`, `Age`): `SimpleImputer(strategy='median')` followed by `StandardScaler()`.
3. **End-to-End Encapsulation:** Every candidate model is wrapped inside a unified `sklearn.pipeline.Pipeline([('preprocessor', preprocessor), ('classifier', model)])`. During 5-fold stratified cross-validation and held-out testing, median imputation and standardization parameters are fitted strictly on training folds only.
4. **Class Imbalance Mitigation:** Since `34.90%` of samples belong to class `1`, classifiers apply `class_weight="balanced"` (or `weights="distance"` for KNN) rather than synthetic oversampling, preserving original feature distributions for SHAP background interpretability.

---

## 10. Machine Learning Algorithms and Model Comparison

Five supervised learning algorithms were trained inside identical leakage-free preprocessing pipelines (`random_state=42`):

| Algorithm | Key Configured Parameters (`backend/ml/train_model.py`) | Imbalance Handling |
| :--- | :--- | :--- |
| **Logistic Regression** | Linear probability model with L2 regularization | `class_weight="balanced"` |
| **Decision Tree** | Pruned CART tree (`max_depth=5`, `min_samples_leaf=8`) | `class_weight="balanced"` |
| **Random Forest** | Ensemble (`n_estimators=300`, `max_depth=7`, `min_samples_leaf=5`) | `class_weight="balanced"` |
| **Support Vector Machine (SVM)** | RBF kernel with Platt scaling (`probability=True`) | `class_weight="balanced"` |
| **K-Nearest Neighbors (KNN)** | Non-parametric neighborhood classifier (`n_neighbors=11`) | `weights="distance"` |

```mermaid
flowchart LR
    CSV["diabetes.csv\n(768 rows)"] --> Split["Stratified 80/20 Split\n614 Train / 154 Test"]
    Split --> Prep["ColumnTransformer\nMedian Imputation (zeros->median)\n+ StandardScaler (Fit on Train Only)"]
    Prep --> Train["Train & 5-Fold Stratified CV\nLR, DT, RF, SVM, KNN"]
    Train --> Eval["Evaluate on 154 Test Rows\nClinical Score Ranking"]
    Eval --> Save["Save Random Forest Pipeline\nbackend/ml/diabetes_model.pkl"]
```

---

## 11. Evaluation Metrics and Actual Results

Because missing a diabetic screening case (`False Negative`) is costlier than flagging a borderline sample (`False Positive`), selection evaluates models using **Accuracy**, **Precision**, **Recall (Diabetic class)**, **F1-Score**, **ROC-AUC**, **Specificity**, and a weighted screening score:

$$\text{Clinical Score} = 0.40 \times \text{Recall} + 0.30 \times \text{F1} + 0.20 \times \text{ROC-AUC} + 0.10 \times \text{Precision}$$

### 11.1 Verified Held-Out Test Set & Cross-Validation Results (`n = 154`)

*(Source: [backend/ml/evaluation_results/model_comparison.json](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/evaluation_results/model_comparison.json))*

| Model | Accuracy | Precision | Recall | F1-Score | ROC-AUC | Specificity | Clinical Score | TP | TN | FP | FN | CV Accuracy | CV Recall | CV F1 | CV ROC-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Random Forest (Selected)** | **0.7338** | **0.6000** | **0.7222** | **0.6555** | **0.8228** | **0.7400** | **0.7101** | **39** | **74** | **26** | **15** | 0.7720 | 0.7148 | 0.6862 | 0.8353 |
| Support Vector Machine | 0.7273 | 0.5909 | 0.7222 | 0.6500 | 0.8139 | 0.7300 | 0.7058 | 39 | 73 | 27 | 15 | 0.7605 | 0.7617 | 0.6902 | 0.8371 |
| Logistic Regression | 0.7338 | 0.6032 | 0.7037 | 0.6496 | 0.8126 | 0.7500 | 0.6992 | 38 | 75 | 25 | 16 | 0.7622 | 0.7010 | 0.6724 | 0.8444 |
| Decision Tree | 0.7273 | 0.6000 | 0.6667 | 0.6316 | 0.7935 | 0.7600 | 0.6748 | 36 | 76 | 24 | 18 | 0.7019 | 0.7481 | 0.6375 | 0.7709 |
| K-Nearest Neighbors | 0.7338 | 0.6327 | 0.5741 | 0.6019 | 0.7944 | 0.8200 | 0.6324 | 31 | 82 | 18 | 23 | 0.7590 | 0.5704 | 0.6224 | 0.8243 |

### 11.2 Model Selection Rationale
Although **K-Nearest Neighbors** and **Logistic Regression** tied **Random Forest** on raw Accuracy (`0.7338`), KNN missed `23` of `54` diabetic test cases (`Recall = 0.5741`), making it unsuitable for screening. **Random Forest** achieved the strongest overall **Clinical Score (`0.7101`)**, highest **ROC-AUC (`0.8228`)**, highest **F1-score (`0.6555`)**, and tied SVM for best **Diabetic Recall (`0.7222`, `TP = 39`, `FN = 15`)** with slightly better Precision (`0.6000` vs `0.5909`) and fewer false positives (`26` vs `27`). Visual charts are stored in [confusion_matrices.png](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/evaluation_results/confusion_matrices.png), [roc_curves.png](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/evaluation_results/roc_curves.png), and [model_comparison.png](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/evaluation_results/model_comparison.png).

---

## 12. SHAP Explainability Methodology

### 12.1 Architecture & Leakage-Free Design
`DiabetesShapExplainer` ([backend/ml/shap_explainer.py](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/shap_explainer.py)) wraps the complete end-to-end saved `Pipeline` (`f(X) = pipeline.predict_proba(X)[:, 1]`) with **`shap.ExactExplainer`**. Wrapping the full pipeline ensures zero-imputation and standardization happen automatically inside each coalition evaluation, while computing exact Shapley values across all $2^8 = 256$ feature subsets without C-extension binary constraints. The background reference dataset consists of `80` rows sampled strictly from the training split (`X_train`, `random_state=42`), establishing a reproducible baseline risk probability of **`0.3826` (`38.26%`)**.

```mermaid
flowchart TD
    BG["80 Background Rows from X_train\nBaseline Risk = 38.26%"] --> EX["shap.ExactExplainer\nover pipeline.predict_proba[:, 1]"]
    Input["Validated 8-Feature Patient Input"] --> EX
    EX --> Contrib["Exact Shapley Contributions (Sum = Predicted Prob - Base)"]
    Contrib --> Pos["positiveContributions\n(Pushed risk UP vs baseline)"]
    Contrib --> Neg["negativeContributions\n(Pulled risk DOWN vs baseline)"]
    Pos --> Text["Plain-Language Non-Causal Text +\nEducational Screening Disclaimer"]
    Neg --> Text
```

### 12.2 Verified Global Feature Importance (`n = 154` Test Records)

*(Source: [backend/ml/evaluation_results/shap/shap_global_importance.json](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/ml/evaluation_results/shap/shap_global_importance.json))*

| Rank | Input Feature | Mean \|SHAP Value\| | Interpretation on Probability Scale |
| :---: | :--- | :---: | :--- |
| 1 | `Glucose` | `0.1271` | Average absolute shift of ~`12.7` percentage points |
| 2 | `BMI` | `0.0717` | Average absolute shift of ~`7.2` percentage points |
| 3 | `Age` | `0.0564` | Average absolute shift of ~`5.6` percentage points |
| 4 | `DiabetesPedigreeFunction` | `0.0348` | Average absolute shift of ~`3.5` percentage points |
| 5 | `Insulin` | `0.0311` | Average absolute shift of ~`3.1` percentage points |
| 6 | `Pregnancies` | `0.0233` | Average absolute shift of ~`2.3` percentage points |
| 7 | `SkinThickness` | `0.0213` | Average absolute shift of ~`2.1` percentage points |
| 8 | `BloodPressure` | `0.0112` | Average absolute shift of ~`1.1` percentage points |

### 12.3 Illustrative Example: Individual Prediction Explanation
*(Verified test-set sample saved in `shap_global_importance.json`, shown as an illustrative output rather than a clinical judgment)*:
- **Model Prediction:** `0` (`Non-Diabetic Risk`), Probability = **`0.4244` (`42.44%`)**, Training Baseline = **`0.3826` (`38.26%`)**.
- **Top Positive Contributions:** `Age` (`34` yrs) = `+0.0578` (`+5.78` percentage points); `Pregnancies` (`7`) = `+0.0563` (`+5.63` pp); `DiabetesPedigreeFunction` (`0.732`) = `+0.0469` (`+4.69` pp).
- **Top Negative Contribution:** `BMI` (`27.4` kg/m²) = `-0.0986` (`-9.86` pp).
- **Non-Causal Framing:** Every explanation explicitly communicates statistical association inside the model rather than medical causation.

---

## 13. Database Design

MediMitra uses SQLite ([backend/database/medimitra.db](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/database/medimitra.db)) via SQLAlchemy ORM ([backend/models.py](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/models.py)).

```mermaid
erDiagram
    USERS ||--o{ HEALTH_ASSESSMENTS : "owns (cascade delete)"

    USERS {
        int id PK
        string full_name "VARCHAR(120), NOT NULL"
        string email UK "VARCHAR(150), UNIQUE, INDEXED"
        string phone "VARCHAR(25), NOT NULL"
        int age "INTEGER, NOT NULL"
        string password_hash "VARCHAR(256), Werkzeug Hash"
        datetime created_at "UTC DateTime"
    }

    HEALTH_ASSESSMENTS {
        int id PK
        int user_id FK "-> users.id, INDEXED"
        int pregnancies
        float glucose
        float blood_pressure
        float skin_thickness
        float insulin
        float bmi
        float diabetes_pedigree
        int age
        int predicted_class "Nullable (0 or 1)"
        float risk_probability "Nullable (0.0 to 1.0)"
        string result_status "VARCHAR(64)"
        datetime created_at "UTC DateTime"
    }
```

Startup schema migration checks in `backend/app.py` (`PRAGMA table_info(health_assessments)`) also ensure pre-existing SQLite databases safely receive `predicted_class` and `risk_probability` columns without data loss.

---

## 14. API Design

MediMitra exposes `11` JSON endpoints under `/api` (documented completely in [API_DOCUMENTATION.md](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/API_DOCUMENTATION.md)):
- **System:** `GET /api/health`
- **Authentication & Profile:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/profile`
- **ML & XAI Inference (Public Prototype Endpoints):** `POST /api/predict`, `POST /api/explain`
- **Patient Assessments (Protected + Ownership Verified via Bearer Token, `TOKEN_SALT = "medimitra-auth-token-v1"`):** `POST /api/assessments`, `GET /api/assessments`, `GET /api/assessments/<id>`, `GET /api/assessments/<id>/explain`, `DELETE /api/assessments/<id>`

CORS permits `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:5174`, and `http://127.0.0.1:5174` (`supports_credentials=False`). All assessment endpoints accept both `PascalCase` and `camelCase` inputs and validate bounds cleanly (`Pregnancies` `0–20` int, `Glucose` `1–400`, `BloodPressure` `20–220`, `SkinThickness` `0–100`, `Insulin` `0–900`, `BMI` `10–70`, `DiabetesPedigreeFunction` `0.01–3`, `Age` `1–120` int). Validation errors return PascalCase keys on `/api/predict` and `/api/explain`, and camelCase keys on `/api/assessments`.

---

## 15. Testing and Results

### 15.1 Executed Automated Verification

| Test Suite | Executed Command / Scope | Result Summary |
| :--- | :--- | :--- |
| **Backend Unit & Integration Suite** ([backend/tests/test_api.py](file:///c:/Users/khyat/OneDrive/Desktop/Resume_Projects/MediMithra/backend/tests/test_api.py)) | `.\backend\venv\Scripts\python.exe -m unittest backend\tests\test_api.py -v` (`TESTING=True`, isolated temporary SQLite database per test) | **`7 / 7` Passed in `2.963s`** (`0` failures, `0` skipped) |
| **Frontend Vite Production Build** | `npm run build` | **Passed in `2.92s`** (`1601` modules bundled, `0` errors) |
| **Live Server & Connectivity Check** | Live `Flask` (`127.0.0.1:5000`) + `Vite` (`localhost:5173`) checks (`GET /api/health`, `POST /api/predict`, `POST /api/explain` with `Origin: http://localhost:5173`) | **`200 OK`** (`database: "connected"`, `modelLoaded: true`, `shapReady: true`, CORS verified) |

### 15.2 Verified Test Cases & Prototype Code Observations
In `backend/tests/test_api.py`, all seven tests execute against isolated temporary SQLite databases:
1. `test_health_check_reports_database_and_model`: Confirms `200 OK`, `"database": "connected"`, `modelLoaded: true`, and `shapReady: true`.
2. `test_predict_valid_pascal_and_camel_case`: Confirms identical class/probability outputs across PascalCase & camelCase inputs, `"modelName": "Random Forest"`, disclaimer presence, and absence of PII keys.
3. `test_predict_low_risk_valid_inputs`: Confirms valid prediction output for low-risk screening profile.
4. `test_predict_rejects_invalid_and_missing_inputs`: Verifies `400 Bad Request` for empty/invalid JSON, missing required fields, non-numeric values, non-integer `Pregnancies`/`Age`, `Glucose=0`, and out-of-range inputs.
5. `test_auth_profile_and_assessments_preserved`: Verifies registration, login token issuance, `/api/profile`, assessment persistence, list retrieval, and deletion.
6. `test_shap_explain_endpoint_and_saved_assessment_explain`: Verifies `/api/explain` and authenticated `/api/assessments/<id>/explain` return genuine SHAP `baseValue`, `topInfluentialFeatures`, positive/negative contributions, and cross-user isolation (`404`).
7. `test_auth_validation_isolation_and_sqlite_persistence`: Verifies duplicate email conflict (`409`), weak/mismatched passwords (`400`), unauthorized access (`401`), SQLite persistence across app contexts, and strict patient record isolation (`404`).

**Minor Observed Prototype UI Notes:**
- In `Dashboard.jsx` (line 282), the secondary notification item displays a leftover placeholder string (`"ML prediction engine will connect in the next phase"`) even though the live ML and SHAP APIs are connected.
- Portal **Settings** (*Assessment Reminders*, *Weekly Health Summary*, and *Preferred Glucose Unit*) are session-local React state only and do not persist to SQLite or convert stored `mg/dL` inputs.

---

## 16. Limitations

### 16.1 Dataset & Machine Learning Limitations
1. **Demographic & Generalizability Scope:** Trained exclusively on the Pima Indians Diabetes Dataset (`768` female subjects aged 21+ of Pima Indian heritage); the model has **not** been clinically validated on broader or multi-ethnic populations.
2. **Small Test Split & Sample Variance:** The `20%` held-out test set contains `154` rows (`54` diabetic positives, `100` non-diabetic), making point estimates (`Recall = 0.7222`, `FN = 15`, `FP = 26`) sensitive to small-sample variance.
3. **High Missing-as-Zero Laboratory Rates:** Zero placeholders in the source dataset (`Insulin`: `374/768`, `SkinThickness`: `227/768`, `BloodPressure`: `35/768`, `BMI`: `11/768`, `Glucose`: `5/768`) required training-median imputation, reducing certainty when `Insulin` or `SkinThickness` are unavailable (`0`).
4. **Uncalibrated Balanced Probabilities:** Using `class_weight="balanced"` improves diabetic sensitivity without post-hoc calibration (e.g., isotonic regression), so the SHAP training baseline (`0.3826` / `38.26%`) reflects balanced training weighting rather than raw dataset prevalence (`34.90%`).
5. **Screening vs. Medical Diagnosis:** Outputs reflect statistical associations and must never replace clinical laboratory diagnostics (fasting glucose, OGTT, or HbA1c) evaluated by a qualified physician.

### 16.2 Prototype Security & Application Limitations
1. **Unauthenticated Public Inference Endpoints:** `POST /api/predict` and `POST /api/explain` do not require Bearer authentication and have no API rate limiting in this local prototype.
2. **Ephemeral `SECRET_KEY` Fallback:** If `SECRET_KEY` is omitted from `backend/.env`, `Config` generates a random `secrets.token_hex(32)` per process startup, invalidating existing tokens after restarts.
3. **Client-Side Token Storage:** CORS is configured with `supports_credentials=False`, storing signed Bearer tokens in browser `sessionStorage` or `localStorage` rather than `HttpOnly` cookies.
4. **Missing Account Recovery:** Email-based password reset (the **Forgot password?** link displays a prototype notice) and multi-factor authentication are not implemented.

---

## 17. Future Scope

1. **Multi-Cohort Calibration & HbA1c Integration:** Retrain and calibrate on multi-demographic clinical cohorts incorporating HbA1c, lipid panels, and lifestyle indicators.
2. **Longitudinal Trend Visualization:** Interactive charts tracking how a patient's Glucose, BMI, Blood Pressure, and risk scores evolve over time.
3. **Exportable PDF Health Reports:** Downloadable screening summaries combining patient readings, prediction score, and SHAP contribution breakdowns for physician review.
4. **Account Recovery & Clinician Portal:** Email-verified password resets and optional role-based clinician consultation views.

---

## 18. Conclusion

**MediMitra** demonstrates a complete, reliable architecture for Explainable AI in preventive health monitoring. By pairing a clean patient portal in React.js and Vite with an authenticated Flask + SQLite backend, leakage-free Scikit-Learn preprocessing, clinically motivated model selection (**Random Forest**, `Recall = 0.7222`, `ROC-AUC = 0.8228`, `Clinical Score = 0.7101`), and exact probability-scale **SHAP** attributions, the system delivers both predictive screening utility and transparent human-understandable reasoning while upholding patient data isolation and non-diagnostic disclaimers.

---

## 19. References

1. Smith, J. W., Everhart, J. E., Dickson, W. C., Knowler, W. C., & Johannes, R. S. (1988). *Using the ADAP learning algorithm to forecast the onset of diabetes mellitus*. Proceedings of the Annual Symposium on Computer Application in Medical Care (Pima Indians Diabetes Dataset).
2. Lundberg, S. M., & Lee, S. I. (2017). *A Unified Approach to Interpreting Model Predictions*. Advances in Neural Information Processing Systems (NeurIPS 30) — SHAP Framework.
3. Pedregosa, F., et al. (2011). *Scikit-learn: Machine Learning in Python*. Journal of Machine Learning Research (JMLR 12), 2825–2830.
4. Pallets Projects. *Flask & Werkzeug Documentation* (https://flask.palletsprojects.com/).
5. SQLAlchemy Project. *SQLAlchemy 2.0 ORM Documentation* (https://docs.sqlalchemy.org/).
6. React & Vite Documentation (https://react.dev/ and https://vite.dev/).
