# MediMitra – System Architecture Diagrams

> **Educational Screening Notice:** MediMitra is an educational Explainable AI (XAI) diabetes risk-screening prototype and patient health monitoring application. It is not clinically validated and does not provide medical diagnoses or treatment advice.

This document illustrates the end-to-end architecture, communication protocols, machine learning pipeline, SHAP explainability workflow, and relational database design of **MediMitra**, based directly on the implemented codebase.

---

## 1. Overall MediMitra System Architecture

The system follows a decoupled three-tier client–server architecture separating the React + Vite frontend SPA, the Flask REST API & ML inference/explainability engine, and SQLite persistence via SQLAlchemy ORM.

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
        Dataset_CSV[("Pima Indians Diabetes Dataset\nbackend/ml/data/diabetes.csv\n(768 rows, 8 features)")]
        Eval_Artifacts["Saved Evaluation & SHAP Charts\nbackend/ml/evaluation_results/"]
    end

    API_Svc -- "HTTP / JSON + Authorization: Bearer <token>" --> Flask_Routes
    ORM_Layer -- "Parameterized SQL Queries" --> SQLite_DB
    Dataset_CSV -. "Training Split Background (n=80, seed=42)" .-> SHAP_Engine
    Dataset_CSV -. "Stratified 80/20 Training & Evaluation" .-> ML_Engine
    ML_Engine -. "Generates Metrics & Plots" .-> Eval_Artifacts
```

---

## 2. Frontend–Backend Communication Sequence

This sequence diagram traces authentication, real-time ML prediction, SHAP individual explanation generation, and database storage across a patient's assessment session.

```mermaid
sequenceDiagram
    actor Patient
    participant React as "React Frontend (Vite)"
    participant API as "src/services/api.js"
    participant Flask as "Flask Backend (app.py)"
    participant DB as "SQLite (medimitra.db)"
    participant ML as "Random Forest Pipeline"
    participant SHAP as "DiabetesShapExplainer"

    Patient->>React: Register or Log In
    React->>API: registerUser() / loginUser()
    API->>Flask: POST /api/auth/login (email, password, rememberMe)
    Flask->>DB: Query User by lowercase email
    DB-->>Flask: User record + password_hash
    Flask->>Flask: Verify Werkzeug hash & sign Bearer token
    Flask-->>API: 200 OK {token, user}
    API->>API: Store token in localStorage or sessionStorage
    API-->>React: Authenticated Patient Session

    Patient->>React: Submit 8-feature Assessment Form
    React->>React: Client-side validation (ranges & required fields)
    
    React->>API: 1. predictDiabetesRisk(pascalPayload)
    API->>Flask: POST /api/predict (8 clinical features)
    Flask->>Flask: validate_assessment_payload()
    Flask->>ML: pipeline.predict() & predict_proba()
    ML-->>Flask: predictedClass (0/1), probability
    Flask-->>API: 200 OK {predictedClass, predictedLabel, probability, disclaimer}

    React->>API: 2. explainDiabetesRisk(pascalPayload)
    API->>Flask: POST /api/explain (8 clinical features)
    Flask->>SHAP: explain_instance(cleaned_inputs)
    SHAP-->>Flask: Base value, topInfluentialFeatures, contributions
    Flask-->>API: 200 OK {explanation}

    React->>API: 3. createAssessment(pascalPayload)
    API->>Flask: POST /api/assessments (Bearer token + 8 features)
    Flask->>Flask: @token_required verification
    Flask->>ML: run_ml_prediction()
    Flask->>DB: INSERT INTO health_assessments (user_id, metrics, prediction)
    DB-->>Flask: Saved record (ASM-XXX)
    Flask-->>API: 201 Created {assessment}

    React-->>Patient: Render Risk Status, Probability & SHAP Explanations
```

---

## 3. Machine Learning Training & Prediction Workflow

The ML subsystem prevents data leakage by encapsulating all imputation and feature scaling inside a Scikit-Learn `Pipeline` fitted strictly on the 80% stratified training partition (`614` training rows, `154` held-out test rows).

```mermaid
flowchart LR
    subgraph Offline["Offline Training & Selection (backend/ml/train_model.py)"]
        Raw["Load diabetes.csv\n(768 rows, 8 features + Outcome)"]
        Split["Stratified 80/20 Split\n(seed=42: 614 Train / 154 Test)"]
        
        subgraph Prep["Leakage-Free ColumnTransformer"]
            ZeroCols["Zero-Invalid Columns:\nGlucose, BloodPressure,\nSkinThickness, Insulin, BMI\n-> SimpleImputer(missing_values=0, median)\n-> StandardScaler()"]
            ValidCols["Zero-Valid Columns:\nPregnancies,\nDiabetesPedigreeFunction, Age\n-> SimpleImputer(median)\n-> StandardScaler()"]
        end

        Models["Train & 5-Fold Stratified CV\n1. Logistic Regression (balanced)\n2. Decision Tree (balanced)\n3. Random Forest (balanced)\n4. Support Vector Machine (RBF, balanced)\n5. K-Nearest Neighbors (distance)"]
        Select["Evaluate on Held-Out Test Set (n=154)\nClinical Score = 0.40*Recall + 0.30*F1\n+ 0.20*ROC-AUC + 0.10*Precision"]
        Artifact[("Save Best Pipeline\nbackend/ml/diabetes_model.pkl\n(Selected: Random Forest)")]

        Raw --> Split --> Prep --> Models --> Select --> Artifact
    end

    subgraph Online["Runtime Inference (POST /api/predict)"]
        Req["Validated 8-Feature JSON\n(PascalCase or camelCase)"]
        DF["Construct 1-Row DataFrame\nwith Exact Feature Order"]
        Load["Loaded Joblib Pipeline\n(Preprocess + Random Forest)"]
        Out["Return JSON:\npredictedClass (0/1),\npredictedLabel, probability,\nmodelName, disclaimer"]

        Req --> DF --> Load --> Out
    end

    Artifact -. "Loaded once at Flask startup" .-> Load
```

---

## 4. SHAP Explainable AI (XAI) Workflow

To keep explanations consistent with the exact preprocessing transformations and resilient on Windows environments without compiled C extensions, `DiabetesShapExplainer` wraps `pipeline.predict_proba[:, 1]` with `shap.ExactExplainer`.

```mermaid
flowchart TD
    Init["Startup Initialization (backend/ml/shap_explainer.py)"]
    BG["Load diabetes.csv & Re-apply Stratified Train Split (seed=42)\nSample 80 Background Rows strictly from X_train"]
    Wrap["Wrap Full Saved Pipeline\nf(X) = pipeline.predict_proba(X)[:, 1]"]
    Explainer["Initialize shap.ExactExplainer(f, background_X_train)"]

    Init --> BG --> Wrap --> Explainer

    Trigger["Request: POST /api/explain OR GET /api/assessments/<id>/explain\n(Triggered after submit OR from Dashboard / Health History Details modal)"]
    Validate["Validate 8 Feature Inputs OR Load Record Owned by Authenticated User"]
    Compute["Compute Exact Shapley Values for Single 1x8 Input Row"]
    Extract["Extract Probability Components:\n- Base Value (baseline expectation = 0.3826 / 38.26%)\n- Predicted Probability (P(Diabetic))\n- Per-Feature Shapley Contribution (in probability & percentage points)"]
    Group["Partition & Sort by Absolute Magnitude:\n- positiveContributions (top 3 SHAP > 0: increases score)\n- negativeContributions (top 3 SHAP < 0: decreases score)\n- contributions (all 8 features sorted descending by absImpact)\n- topInfluentialFeatures (Top 3 display names)"]
    Translate["Generate Plain-Language Statistical Descriptions\n+ Zero-Imputation Notes (Insulin / SkinThickness)\n+ Non-Diagnostic Educational Disclaimer"]
    Render["React Results Page Renders\nFeature Impact Bars & Plain-Language Cards"]

    Trigger --> Validate --> Compute --> Extract --> Group --> Translate --> Render
    Explainer -. "Provides explainer instance" .-> Compute
```

---

## 5. Database Schema & Entity-Relationship Diagram

MediMitra uses SQLite managed through Flask-SQLAlchemy (`backend/models.py`). A strict one-to-many foreign-key relationship enforces patient-level ownership across all stored assessments.

```mermaid
erDiagram
    USERS ||--o{ HEALTH_ASSESSMENTS : "owns (1 to many, cascade delete)"

    USERS {
        int id PK "Primary Key (Auto-increment)"
        string full_name "VARCHAR(120), NOT NULL"
        string email UK "VARCHAR(150), UNIQUE, INDEXED, NOT NULL"
        string phone "VARCHAR(25), NOT NULL"
        int age "INTEGER, NOT NULL"
        string password_hash "VARCHAR(256), Werkzeug Hash, NOT NULL"
        datetime created_at "UTC Timestamp, NOT NULL"
    }

    HEALTH_ASSESSMENTS {
        int id PK "Primary Key (Formatted externally as ASM-XXX)"
        int user_id FK "Foreign Key -> users.id, INDEXED, NOT NULL"
        int pregnancies "INTEGER, NOT NULL"
        float glucose "FLOAT, NOT NULL"
        float blood_pressure "FLOAT, NOT NULL"
        float skin_thickness "FLOAT, NOT NULL"
        float insulin "FLOAT, NOT NULL"
        float bmi "FLOAT, NOT NULL"
        float diabetes_pedigree "FLOAT, NOT NULL"
        int age "INTEGER, NOT NULL"
        int predicted_class "INTEGER (0 or 1, nullable)"
        float risk_probability "FLOAT (0.0 to 1.0, nullable)"
        string result_status "VARCHAR(64), default 'Pending ML Model'"
        datetime created_at "UTC Timestamp, NOT NULL"
    }
```

### API Ownership & Access Rules
- **User Account (`users`)**: Exposed externally with `patientCode` (`MM-PT-001`), `fullName`, `email`, `phone`, `age`, and `createdAt`. `password_hash` is never serialized.
- **Health Assessment (`health_assessments`)**: Every read (`GET /api/assessments/<id>`), explanation (`GET /api/assessments/<id>/explain`), and deletion (`DELETE /api/assessments/<id>`) verifies `record.user_id == current_user.id`, returning `404 Not Found` if an unauthorized user attempts cross-patient access.
