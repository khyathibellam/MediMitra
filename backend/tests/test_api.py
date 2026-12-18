import gc
import os
import sys
import tempfile
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app  # noqa: E402
from models import db, User  # noqa: E402


class MediMitraBackendAPITestCase(unittest.TestCase):
    def setUp(self):
        self.tmp_db = Path(tempfile.gettempdir()) / f"medimitra_test_{os.getpid()}.db"
        if self.tmp_db.exists():
            try:
                self.tmp_db.unlink()
            except OSError:
                pass

        self.app = create_app(
            {
                "TESTING": True,
                "SQLALCHEMY_DATABASE_URI": f"sqlite:///{self.tmp_db}",
                "SECRET_KEY": "unit-test-secret-key",
            }
        )
        self.client = self.app.test_client()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.engine.dispose()
        del self.client
        del self.app
        gc.collect()
        if self.tmp_db.exists():
            try:
                self.tmp_db.unlink()
            except OSError:
                pass

    def test_health_check_reports_database_and_model(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        body = res.get_json()
        self.assertEqual(body["status"], "ok")
        self.assertEqual(body["database"], "connected")
        self.assertTrue(body["modelLoaded"])
        self.assertTrue(body["shapReady"])

    def test_predict_valid_pascal_and_camel_case(self):
        pascal_payload = {
            "Pregnancies": 2,
            "Glucose": 148,
            "BloodPressure": 72,
            "SkinThickness": 35,
            "Insulin": 0,
            "BMI": 33.6,
            "DiabetesPedigreeFunction": 0.627,
            "Age": 50,
        }
        camel_payload = {
            "pregnancies": 2,
            "glucose": 148,
            "bloodPressure": 72,
            "skinThickness": 35,
            "insulin": 0,
            "bmi": 33.6,
            "diabetesPedigreeFunction": 0.627,
            "age": 50,
        }

        res_pascal = self.client.post("/api/predict", json=pascal_payload)
        self.assertEqual(res_pascal.status_code, 200, res_pascal.get_json())
        body_pascal = res_pascal.get_json()

        self.assertIn(body_pascal["predictedClass"], (0, 1))
        self.assertIn(
            body_pascal["predictedLabel"],
            ("Diabetic Risk", "Non-Diabetic Risk"),
        )
        self.assertIsNotNone(body_pascal["probability"])
        self.assertGreaterEqual(body_pascal["probability"], 0.0)
        self.assertLessEqual(body_pascal["probability"], 1.0)
        self.assertEqual(body_pascal["modelName"], "Random Forest")
        self.assertIn("disclaimer", body_pascal)
        # Ensure no patient PII or secrets leak in prediction response
        self.assertNotIn("email", body_pascal)
        self.assertNotIn("user", body_pascal)

        res_camel = self.client.post("/api/predict", json=camel_payload)
        self.assertEqual(res_camel.status_code, 200)
        body_camel = res_camel.get_json()
        self.assertEqual(body_camel["predictedClass"], body_pascal["predictedClass"])
        self.assertEqual(body_camel["probability"], body_pascal["probability"])

    def test_predict_low_risk_valid_inputs(self):
        res = self.client.post(
            "/api/predict",
            json={
                "Pregnancies": 0,
                "Glucose": 88,
                "BloodPressure": 66,
                "SkinThickness": 20,
                "Insulin": 70,
                "BMI": 22.1,
                "DiabetesPedigreeFunction": 0.25,
                "Age": 24,
            },
        )
        self.assertEqual(res.status_code, 200)
        body = res.get_json()
        self.assertIn(body["predictedClass"], (0, 1))
        self.assertAlmostEqual(
            body["probabilities"]["nonDiabetic"] + body["probabilities"]["diabetic"],
            1.0,
            places=3,
        )

    def test_predict_rejects_invalid_and_missing_inputs(self):
        # 1. Missing field
        res_missing = self.client.post(
            "/api/predict",
            json={
                "Pregnancies": 1,
                "BloodPressure": 70,
                "SkinThickness": 20,
                "Insulin": 80,
                "BMI": 25.0,
                "DiabetesPedigreeFunction": 0.4,
                "Age": 30,
            },
        )
        self.assertEqual(res_missing.status_code, 400)
        self.assertIn("Glucose", res_missing.get_json()["errors"])

        # 2. Non-numeric string
        res_str = self.client.post(
            "/api/predict",
            json={
                "Pregnancies": 1,
                "Glucose": "not-a-number",
                "BloodPressure": 70,
                "SkinThickness": 20,
                "Insulin": 80,
                "BMI": 25.0,
                "DiabetesPedigreeFunction": 0.4,
                "Age": 30,
            },
        )
        self.assertEqual(res_str.status_code, 400)
        self.assertIn("Glucose", res_str.get_json()["errors"])

        # 3. Boolean value rejected
        res_bool = self.client.post(
            "/api/predict",
            json={
                "Pregnancies": True,
                "Glucose": 110,
                "BloodPressure": 70,
                "SkinThickness": 20,
                "Insulin": 80,
                "BMI": 25.0,
                "DiabetesPedigreeFunction": 0.4,
                "Age": 30,
            },
        )
        self.assertEqual(res_bool.status_code, 400)
        self.assertIn("Pregnancies", res_bool.get_json()["errors"])

        # 4. Out-of-range / negative values rejected
        res_range = self.client.post(
            "/api/predict",
            json={
                "Pregnancies": -2,
                "Glucose": 0,
                "BloodPressure": 300,
                "SkinThickness": 20,
                "Insulin": -5,
                "BMI": 5,
                "DiabetesPedigreeFunction": 0.4,
                "Age": 150,
            },
        )
        self.assertEqual(res_range.status_code, 400)
        errs = res_range.get_json()["errors"]
        self.assertIn("Pregnancies", errs)
        self.assertIn("Glucose", errs)
        self.assertIn("BloodPressure", errs)
        self.assertIn("Insulin", errs)
        self.assertIn("BMI", errs)
        self.assertIn("Age", errs)

        # 5. Fractional age rejected
        res_frac = self.client.post(
            "/api/predict",
            json={
                "Pregnancies": 1,
                "Glucose": 110,
                "BloodPressure": 70,
                "SkinThickness": 20,
                "Insulin": 80,
                "BMI": 25.0,
                "DiabetesPedigreeFunction": 0.4,
                "Age": 30.5,
            },
        )
        self.assertEqual(res_frac.status_code, 400)
        self.assertIn("Age", res_frac.get_json()["errors"])

        # 6. Non-JSON body rejected
        res_bad_json = self.client.post(
            "/api/predict",
            data="not json",
            content_type="text/plain",
        )
        self.assertEqual(res_bad_json.status_code, 400)

    def test_auth_profile_and_assessments_preserved(self):
        # Unauthenticated profile is blocked
        self.assertEqual(self.client.get("/api/profile").status_code, 401)

        # Register & Login
        reg = self.client.post(
            "/api/auth/register",
            json={
                "fullName": "Asha Verma",
                "email": "asha@example.com",
                "phone": "+91 9876543210",
                "age": 32,
                "password": "Password123",
                "confirmPassword": "Password123",
            },
        )
        self.assertEqual(reg.status_code, 201)

        login = self.client.post(
            "/api/auth/login",
            json={"email": "asha@example.com", "password": "Password123"},
        )
        self.assertEqual(login.status_code, 200)
        token = login.get_json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Profile
        prof = self.client.get("/api/profile", headers=headers)
        self.assertEqual(prof.status_code, 200)
        self.assertEqual(prof.get_json()["user"]["fullName"], "Asha Verma")

        # Create & retrieve assessment
        create = self.client.post(
            "/api/assessments",
            headers=headers,
            json={
                "pregnancies": 1,
                "glucose": 118,
                "bloodPressure": 76,
                "skinThickness": 24,
                "insulin": 90,
                "bmi": 26.2,
                "diabetesPedigreeFunction": 0.45,
                "age": 32,
            },
        )
        self.assertEqual(create.status_code, 201)
        created_asm = create.get_json()["assessment"]
        self.assertIn(created_asm["predictedClass"], (0, 1))
        self.assertIsNotNone(created_asm["riskProbability"])
        self.assertIn(
            created_asm["resultStatus"],
            ("Diabetic Risk", "Non-Diabetic Risk"),
        )
        nid = created_asm["numericId"]

        listing = self.client.get("/api/assessments", headers=headers)
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.get_json()["total"], 1)

        delete = self.client.delete(f"/api/assessments/{nid}", headers=headers)
        self.assertEqual(delete.status_code, 200)

    def test_shap_explain_endpoint_and_saved_assessment_explain(self):
        payload = {
            "Pregnancies": 2,
            "Glucose": 148,
            "BloodPressure": 72,
            "SkinThickness": 35,
            "Insulin": 0,
            "BMI": 33.6,
            "DiabetesPedigreeFunction": 0.627,
            "Age": 50,
        }

        pred_res = self.client.post("/api/predict", json=payload)
        self.assertEqual(pred_res.status_code, 200)
        pred_body = pred_res.get_json()

        exp_res = self.client.post("/api/explain", json=payload)
        self.assertEqual(exp_res.status_code, 200, exp_res.get_json())
        exp = exp_res.get_json()["explanation"]

        # Verify SHAP aligns with actual model prediction
        self.assertEqual(exp["predictedClass"], pred_body["predictedClass"])
        self.assertAlmostEqual(exp["predictedProbability"], pred_body["probability"], places=3)
        self.assertEqual(len(exp["contributions"]), 8)
        shap_sum = exp["baseValue"] + sum(c["shapValue"] for c in exp["contributions"])
        self.assertAlmostEqual(shap_sum, exp["predictedProbability"], places=2)
        self.assertIn("not a medical diagnosis", exp["disclaimer"].lower())

        # Invalid input rejected by /api/explain
        bad_exp = self.client.post("/api/explain", json={"Glucose": -10})
        self.assertEqual(bad_exp.status_code, 400)

        # Saved assessment explanation endpoint respects user ownership
        self.client.post(
            "/api/auth/register",
            json={
                "fullName": "Owner User",
                "email": "owner@example.com",
                "phone": "9876543210",
                "age": 50,
                "password": "Password123",
                "confirmPassword": "Password123",
            },
        )
        tok_owner = self.client.post(
            "/api/auth/login",
            json={"email": "owner@example.com", "password": "Password123"},
        ).get_json()["token"]
        nid = self.client.post(
            "/api/assessments",
            headers={"Authorization": f"Bearer {tok_owner}"},
            json=payload,
        ).get_json()["assessment"]["numericId"]

        saved_exp = self.client.get(
            f"/api/assessments/{nid}/explain",
            headers={"Authorization": f"Bearer {tok_owner}"},
        )
        self.assertEqual(saved_exp.status_code, 200)
        self.assertEqual(
            saved_exp.get_json()["explanation"]["predictedClass"],
            pred_body["predictedClass"],
        )

        # Another user cannot access owner's saved assessment explanation
        self.client.post(
            "/api/auth/register",
            json={
                "fullName": "Other User",
                "email": "other@example.com",
                "phone": "9123456780",
                "age": 30,
                "password": "Password123",
                "confirmPassword": "Password123",
            },
        )
        tok_other = self.client.post(
            "/api/auth/login",
            json={"email": "other@example.com", "password": "Password123"},
        ).get_json()["token"]
        forbidden = self.client.get(
            f"/api/assessments/{nid}/explain",
            headers={"Authorization": f"Bearer {tok_other}"},
        )
        self.assertEqual(forbidden.status_code, 404)

    def test_auth_validation_isolation_and_sqlite_persistence(self):
        # 1. Invalid registration inputs
        bad_reg = self.client.post(
            "/api/auth/register",
            json={
                "fullName": "A",
                "email": "not-an-email",
                "phone": "123",
                "age": 0,
                "password": "short",
                "confirmPassword": "mismatch",
            },
        )
        self.assertEqual(bad_reg.status_code, 400)
        reg_errs = bad_reg.get_json()["errors"]
        self.assertIn("fullName", reg_errs)
        self.assertIn("email", reg_errs)
        self.assertIn("phone", reg_errs)
        self.assertIn("age", reg_errs)
        self.assertIn("password", reg_errs)
        self.assertIn("confirmPassword", reg_errs)

        # 2. Register User 1 & verify duplicate email -> 409
        user1 = {
            "fullName": "Priya Nair",
            "email": "priya@example.com",
            "phone": "+91 9876543210",
            "age": 41,
            "password": "Password123",
            "confirmPassword": "Password123",
        }
        self.assertEqual(self.client.post("/api/auth/register", json=user1).status_code, 201)
        self.assertEqual(self.client.post("/api/auth/register", json=user1).status_code, 409)

        # 3. Wrong password -> 401; malformed token -> 401
        self.assertEqual(
            self.client.post(
                "/api/auth/login",
                json={"email": "priya@example.com", "password": "WrongPassword"},
            ).status_code,
            401,
        )
        self.assertEqual(
            self.client.get(
                "/api/profile",
                headers={"Authorization": "Bearer tampered.invalid.token"},
            ).status_code,
            401,
        )

        # 4. Login User 1 (rememberMe=False) and create an assessment
        tok1 = self.client.post(
            "/api/auth/login",
            json={"email": "priya@example.com", "password": "Password123", "rememberMe": False},
        ).get_json()["token"]
        h1 = {"Authorization": f"Bearer {tok1}"}
        asm_payload = {
            "Pregnancies": 3,
            "Glucose": 135,
            "BloodPressure": 78,
            "SkinThickness": 28,
            "Insulin": 110,
            "BMI": 29.4,
            "DiabetesPedigreeFunction": 0.51,
            "Age": 41,
        }
        created_id = self.client.post("/api/assessments", headers=h1, json=asm_payload).get_json()[
            "assessment"
        ]["numericId"]

        # 5. Register & login User 2; verify User 2 cannot list, view, or delete User 1's record
        user2 = {
            "fullName": "Vikram Rao",
            "email": "vikram@example.com",
            "phone": "9123456789",
            "age": 36,
            "password": "Password123",
            "confirmPassword": "Password123",
        }
        self.assertEqual(self.client.post("/api/auth/register", json=user2).status_code, 201)
        tok2 = self.client.post(
            "/api/auth/login",
            json={"email": "vikram@example.com", "password": "Password123", "rememberMe": True},
        ).get_json()["token"]
        h2 = {"Authorization": f"Bearer {tok2}"}

        self.assertEqual(self.client.get("/api/assessments", headers=h2).get_json()["total"], 0)
        self.assertEqual(self.client.get(f"/api/assessments/{created_id}", headers=h2).status_code, 404)
        self.assertEqual(self.client.delete(f"/api/assessments/{created_id}", headers=h2).status_code, 404)

        # 6. Verify SQLite persistence across app reload
        with self.app.app_context():
            db.session.remove()
            db.engine.dispose()
        reloaded_app = create_app(
            {
                "TESTING": True,
                "SQLALCHEMY_DATABASE_URI": f"sqlite:///{self.tmp_db}",
                "SECRET_KEY": "unit-test-secret-key",
            }
        )
        reloaded_client = reloaded_app.test_client()
        reloaded_list = reloaded_client.get("/api/assessments", headers=h1)
        self.assertEqual(reloaded_list.status_code, 200)
        self.assertEqual(reloaded_list.get_json()["total"], 1)
        with reloaded_app.app_context():
            db.session.remove()
            db.engine.dispose()


if __name__ == "__main__":
    unittest.main(verbosity=2)
