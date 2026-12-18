import math
import os
import re
from datetime import datetime, timezone
from functools import wraps
from pathlib import Path
import joblib
import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from sqlalchemy import text
from config import Config
from models import db, User, HealthAssessment
from ml.shap_explainer import DiabetesShapExplainer

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
PHONE_REGEX = re.compile(r"^\+?\d{10,15}$")

PREDICTION_FEATURE_COLUMNS = [
    "Pregnancies",
    "Glucose",
    "BloodPressure",
    "SkinThickness",
    "Insulin",
    "BMI",
    "DiabetesPedigreeFunction",
    "Age",
]


def load_ml_artifact(model_path: Path):
    """Load the saved Joblib preprocessing and ML prediction pipeline."""
    if not model_path.exists():
        raise FileNotFoundError(
            f"Diabetes ML model file not found at {model_path}."
        )
    artifact = joblib.load(model_path)
    if isinstance(artifact, dict) and "pipeline" in artifact:
        return artifact
    return {
        "model_name": "Saved Diabetes Pipeline",
        "pipeline": artifact,
        "feature_columns": PREDICTION_FEATURE_COLUMNS,
    }


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    db.init_app(app)
    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["FRONTEND_ORIGINS"]}},
        supports_credentials=False,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    )

    with app.app_context():
        db.create_all()
        # Ensure existing SQLite DBs created before ML integration get prediction columns safely
        cols_info = db.session.execute(
            text("PRAGMA table_info(health_assessments)")
        ).fetchall()
        existing_cols = {row[1] for row in cols_info}
        if "predicted_class" not in existing_cols:
            db.session.execute(
                text("ALTER TABLE health_assessments ADD COLUMN predicted_class INTEGER")
            )
        if "risk_probability" not in existing_cols:
            db.session.execute(
                text("ALTER TABLE health_assessments ADD COLUMN risk_probability FLOAT")
            )
        db.session.commit()

    model_path = Path(app.config["MODEL_PATH"])
    try:
        ml_artifact = load_ml_artifact(model_path)
    except Exception:
        ml_artifact = None

    try:
        shap_explainer = DiabetesShapExplainer(model_path=model_path)
    except Exception:
        shap_explainer = None

    serializer = URLSafeTimedSerializer(app.config["SECRET_KEY"])

    def generate_auth_token(user_id: int, remember_me: bool = False) -> str:
        payload = {"user_id": user_id, "remember": bool(remember_me)}
        return serializer.dumps(payload, salt=app.config["TOKEN_SALT"])

    def verify_auth_token(token: str):
        try:
            data, issued_at = serializer.loads(
                token,
                salt=app.config["TOKEN_SALT"],
                max_age=app.config["TOKEN_EXPIRES_REMEMBER"],
                return_timestamp=True,
            )
            ttl = (
                app.config["TOKEN_EXPIRES_REMEMBER"]
                if data.get("remember")
                else app.config["TOKEN_EXPIRES_DEFAULT"]
            )
            now_utc = datetime.now(timezone.utc)
            issued_utc = (
                issued_at.replace(tzinfo=timezone.utc)
                if issued_at.tzinfo is None
                else issued_at
            )
            if (now_utc - issued_utc).total_seconds() > ttl:
                return None

            user_id = data.get("user_id")
            if not user_id:
                return None
            return db.session.get(User, user_id)
        except (BadSignature, SignatureExpired):
            return None

    def token_required(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            auth_header = request.headers.get("Authorization", "").strip()
            if not auth_header.startswith("Bearer "):
                return (
                    jsonify({"error": "Authentication required. Please log in."}),
                    401,
                )

            token = auth_header[7:].strip()
            if not token:
                return jsonify({"error": "Invalid authentication token."}), 401

            user = verify_auth_token(token)
            if not user:
                return (
                    jsonify({"error": "Session expired or invalid. Please log in again."}),
                    401,
                )

            return fn(user, *args, **kwargs)

        return wrapper

    def parse_number(value, label, min_val, max_val, integer_only=False):
        if value is None or isinstance(value, bool) or str(value).strip() == "":
            return None, f"{label} is required."
        try:
            num = float(value)
        except (TypeError, ValueError):
            return None, f"{label} must be a valid number."

        if not math.isfinite(num):
            return None, f"{label} must be a finite number."

        if integer_only:
            if not num.is_integer():
                return None, f"{label} must be a whole number."
            num = int(num)

        if num < min_val or num > max_val:
            return None, f"{label} must be between {min_val} and {max_val}."

        return num, None

    def validate_assessment_payload(data: dict, camel_error_keys: bool = False):
        """Validate all 8 diabetes assessment inputs (supports PascalCase and camelCase)."""
        def get_field(pascal_key: str, camel_key: str):
            if pascal_key in data:
                return data.get(pascal_key)
            return data.get(camel_key)

        pregnancies, e1 = parse_number(
            get_field("Pregnancies", "pregnancies"),
            "Pregnancies",
            0,
            20,
            integer_only=True,
        )
        glucose, e2 = parse_number(
            get_field("Glucose", "glucose"),
            "Glucose Level",
            1,
            400,
        )
        blood_pressure, e3 = parse_number(
            get_field("BloodPressure", "bloodPressure"),
            "Blood Pressure",
            20,
            220,
        )
        skin_thickness, e4 = parse_number(
            get_field("SkinThickness", "skinThickness"),
            "Skin Thickness",
            0,
            100,
        )
        insulin, e5 = parse_number(
            get_field("Insulin", "insulin"),
            "Insulin Level",
            0,
            900,
        )
        bmi, e6 = parse_number(
            get_field("BMI", "bmi"),
            "Body Mass Index (BMI)",
            10,
            70,
        )
        pedigree, e7 = parse_number(
            get_field("DiabetesPedigreeFunction", "diabetesPedigreeFunction"),
            "Diabetes Pedigree Function",
            0.01,
            3,
        )
        age, e8 = parse_number(
            get_field("Age", "age"),
            "Age",
            1,
            120,
            integer_only=True,
        )

        errors = {}
        field_checks = [
            ("pregnancies" if camel_error_keys else "Pregnancies", e1),
            ("glucose" if camel_error_keys else "Glucose", e2),
            ("bloodPressure" if camel_error_keys else "BloodPressure", e3),
            ("skinThickness" if camel_error_keys else "SkinThickness", e4),
            ("insulin" if camel_error_keys else "Insulin", e5),
            ("bmi" if camel_error_keys else "BMI", e6),
            ("diabetesPedigree" if camel_error_keys else "DiabetesPedigreeFunction", e7),
            ("age" if camel_error_keys else "Age", e8),
        ]
        for key, err in field_checks:
            if err:
                errors[key] = err

        cleaned = {
            "Pregnancies": pregnancies,
            "Glucose": glucose,
            "BloodPressure": blood_pressure,
            "SkinThickness": skin_thickness,
            "Insulin": insulin,
            "BMI": bmi,
            "DiabetesPedigreeFunction": pedigree,
            "Age": age,
        }
        return cleaned, errors

    @app.get("/api/health")
    def health_check():
        try:
            db.session.execute(text("SELECT 1"))
            return (
                jsonify(
                    {
                        "status": "ok",
                        "service": "MediMitra Backend",
                        "database": "connected",
                        "modelLoaded": ml_artifact is not None,
                        "shapReady": shap_explainer is not None,
                    }
                ),
                200,
            )
        except Exception:
            return jsonify({"status": "error", "message": "Database unavailable"}), 500

    def run_ml_prediction(cleaned_inputs: dict):
        """Run the loaded Joblib pipeline and return structured prediction metadata."""
        feature_columns = ml_artifact.get(
            "feature_columns", PREDICTION_FEATURE_COLUMNS
        )
        input_df = pd.DataFrame(
            [{col: cleaned_inputs[col] for col in feature_columns}],
            columns=feature_columns,
        )
        pipeline = ml_artifact["pipeline"]
        predicted_class = int(pipeline.predict(input_df)[0])

        probability = None
        probabilities = None
        if hasattr(pipeline, "predict_proba"):
            proba_row = pipeline.predict_proba(input_df)[0]
            non_diabetic_prob = round(float(proba_row[0]), 4)
            diabetic_prob = round(float(proba_row[1]), 4)
            probability = diabetic_prob
            probabilities = {
                "nonDiabetic": non_diabetic_prob,
                "diabetic": diabetic_prob,
            }

        predicted_label = (
            "Diabetic Risk" if predicted_class == 1 else "Non-Diabetic Risk"
        )
        return {
            "predictedClass": predicted_class,
            "predictedLabel": predicted_label,
            "probability": probability,
            "probabilities": probabilities,
            "modelName": ml_artifact.get("model_name", "Saved Diabetes Pipeline"),
        }

    # -------------------- ML Prediction Route --------------------
    @app.post("/api/predict")
    def predict_diabetes_risk():
        if ml_artifact is None:
            return (
                jsonify(
                    {
                        "error": "Prediction model is currently unavailable. Please contact support."
                    }
                ),
                503,
            )

        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON request body."}), 400

        cleaned_inputs, errors = validate_assessment_payload(data)
        if errors:
            first_error = next(iter(errors.values()))
            return jsonify({"error": first_error, "errors": errors}), 400

        try:
            result = run_ml_prediction(cleaned_inputs)
            return (
                jsonify(
                    {
                        **result,
                        "disclaimer": (
                            "This prediction is generated by a machine learning screening "
                            "model for educational and preventive monitoring purposes only "
                            "and is not a medical diagnosis."
                        ),
                    }
                ),
                200,
            )
        except Exception:
            return (
                jsonify(
                    {
                        "error": "Unable to generate prediction due to an internal model error."
                    }
                ),
                500,
            )

    @app.post("/api/explain")
    def explain_diabetes_prediction():
        if shap_explainer is None:
            return (
                jsonify(
                    {
                        "error": "SHAP explainability service is currently unavailable."
                    }
                ),
                503,
            )

        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON request body."}), 400

        cleaned_inputs, errors = validate_assessment_payload(data)
        if errors:
            first_error = next(iter(errors.values()))
            return jsonify({"error": first_error, "errors": errors}), 400

        try:
            explanation = shap_explainer.explain_instance(cleaned_inputs)
            return jsonify({"explanation": explanation}), 200
        except Exception:
            return (
                jsonify(
                    {
                        "error": "Unable to compute feature explanation right now."
                    }
                ),
                500,
            )

    # -------------------- Authentication Routes --------------------
    @app.post("/api/auth/register")
    def register():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON request body."}), 400

        full_name = str(data.get("fullName", "")).strip()
        email = str(data.get("email", "")).strip().lower()
        phone = str(data.get("phone", "")).strip()
        age_raw = data.get("age")
        password = str(data.get("password", ""))
        confirm_password = data.get("confirmPassword")

        errors = {}

        if not full_name:
            errors["fullName"] = "Full name is required."
        elif len(full_name) < 2 or len(full_name) > 120:
            errors["fullName"] = "Full name must be between 2 and 120 characters."

        if not email:
            errors["email"] = "Email address is required."
        elif not EMAIL_REGEX.match(email):
            errors["email"] = "Please enter a valid email address."

        phone_digits = re.sub(r"[\s\-()]", "", phone)
        if not phone:
            errors["phone"] = "Phone number is required."
        elif not PHONE_REGEX.match(phone_digits):
            errors["phone"] = "Enter a valid phone number (10 to 15 digits)."

        age_val, age_err = parse_number(age_raw, "Age", 1, 120, integer_only=True)
        if age_err:
            errors["age"] = age_err

        if not password:
            errors["password"] = "Password is required."
        elif len(password) < 8:
            errors["password"] = "Password must be at least 8 characters."

        if confirm_password is not None and str(confirm_password) != password:
            errors["confirmPassword"] = "Passwords do not match."

        if errors:
            first_error = next(iter(errors.values()))
            return jsonify({"error": first_error, "errors": errors}), 400

        existing_user = User.query.filter_by(email=email).first()
        if existing_user:
            return (
                jsonify(
                    {
                        "error": "An account with this email already exists.",
                        "errors": {"email": "An account with this email already exists."},
                    }
                ),
                409,
            )

        user = User(
            full_name=full_name,
            email=email,
            phone=phone,
            age=age_val,
        )
        user.set_password(password)

        db.session.add(user)
        db.session.commit()

        return (
            jsonify(
                {
                    "message": "Account created successfully. You can now log in.",
                    "user": user.to_dict(),
                }
            ),
            201,
        )

    @app.post("/api/auth/login")
    def login():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON request body."}), 400

        email = str(data.get("email", "")).strip().lower()
        password = str(data.get("password", ""))
        remember_me = bool(data.get("rememberMe", False))

        errors = {}
        if not email:
            errors["email"] = "Email address is required."
        elif not EMAIL_REGEX.match(email):
            errors["email"] = "Please enter a valid email address."

        if not password:
            errors["password"] = "Password is required."

        if errors:
            first_error = next(iter(errors.values()))
            return jsonify({"error": first_error, "errors": errors}), 400

        user = User.query.filter_by(email=email).first()
        if not user or not user.check_password(password):
            return jsonify({"error": "Invalid email address or password."}), 401

        token = generate_auth_token(user.id, remember_me=remember_me)
        return (
            jsonify(
                {
                    "message": "Login successful.",
                    "token": token,
                    "user": user.to_dict(),
                }
            ),
            200,
        )

    # -------------------- Patient Profile Route --------------------
    @app.get("/api/profile")
    @token_required
    def get_profile(current_user: User):
        return jsonify({"user": current_user.to_dict()}), 200

    # -------------------- Health Assessment Routes --------------------
    @app.post("/api/assessments")
    @token_required
    def create_assessment(current_user: User):
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Invalid JSON request body."}), 400

        cleaned, errors = validate_assessment_payload(data, camel_error_keys=True)
        if errors:
            first_error = next(iter(errors.values()))
            return jsonify({"error": first_error, "errors": errors}), 400

        predicted_class = None
        risk_probability = None
        result_status = "Pending ML Model"

        if ml_artifact is not None:
            try:
                ml_res = run_ml_prediction(cleaned)
                predicted_class = ml_res["predictedClass"]
                risk_probability = ml_res["probability"]
                result_status = ml_res["predictedLabel"]
            except Exception:
                pass

        assessment = HealthAssessment(
            user_id=current_user.id,
            pregnancies=cleaned["Pregnancies"],
            glucose=cleaned["Glucose"],
            blood_pressure=cleaned["BloodPressure"],
            skin_thickness=cleaned["SkinThickness"],
            insulin=cleaned["Insulin"],
            bmi=cleaned["BMI"],
            diabetes_pedigree=cleaned["DiabetesPedigreeFunction"],
            age=cleaned["Age"],
            predicted_class=predicted_class,
            risk_probability=risk_probability,
            result_status=result_status,
        )
        db.session.add(assessment)
        db.session.commit()

        return (
            jsonify(
                {
                    "message": "Health assessment saved successfully.",
                    "assessment": assessment.to_dict(),
                }
            ),
            201,
        )

    @app.get("/api/assessments")
    @token_required
    def list_assessments(current_user: User):
        records = (
            HealthAssessment.query.filter_by(user_id=current_user.id)
            .order_by(HealthAssessment.created_at.desc(), HealthAssessment.id.desc())
            .all()
        )
        return (
            jsonify(
                {
                    "assessments": [item.to_dict() for item in records],
                    "total": len(records),
                }
            ),
            200,
        )

    @app.get("/api/assessments/<int:assessment_id>")
    @token_required
    def get_assessment(current_user: User, assessment_id: int):
        record = db.session.get(HealthAssessment, assessment_id)
        if not record or record.user_id != current_user.id:
            return jsonify({"error": "Assessment record not found."}), 404

        return jsonify({"assessment": record.to_dict()}), 200

    @app.get("/api/assessments/<int:assessment_id>/explain")
    @token_required
    def explain_saved_assessment(current_user: User, assessment_id: int):
        record = db.session.get(HealthAssessment, assessment_id)
        if not record or record.user_id != current_user.id:
            return jsonify({"error": "Assessment record not found."}), 404

        if shap_explainer is None:
            return (
                jsonify(
                    {
                        "error": "SHAP explainability service is currently unavailable."
                    }
                ),
                503,
            )

        try:
            explanation = shap_explainer.explain_instance(
                {
                    "Pregnancies": record.pregnancies,
                    "Glucose": record.glucose,
                    "BloodPressure": record.blood_pressure,
                    "SkinThickness": record.skin_thickness,
                    "Insulin": record.insulin,
                    "BMI": record.bmi,
                    "DiabetesPedigreeFunction": record.diabetes_pedigree,
                    "Age": record.age,
                }
            )
            return jsonify({"assessmentId": f"ASM-{record.id:03d}", "explanation": explanation}), 200
        except Exception:
            return (
                jsonify(
                    {
                        "error": "Unable to compute feature explanation for this assessment."
                    }
                ),
                500,
            )

    @app.delete("/api/assessments/<int:assessment_id>")
    @token_required
    def delete_assessment(current_user: User, assessment_id: int):
        record = db.session.get(HealthAssessment, assessment_id)
        if not record or record.user_id != current_user.id:
            return jsonify({"error": "Assessment record not found."}), 404

        db.session.delete(record)
        db.session.commit()

        return jsonify({"message": "Assessment deleted successfully."}), 200

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "true").lower() == "true"
    use_reloader = os.environ.get("FLASK_USE_RELOADER", "false").lower() == "true"
    app.run(host="127.0.0.1", port=port, debug=debug, use_reloader=use_reloader)
