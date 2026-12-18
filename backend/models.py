from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False, index=True)
    phone = db.Column(db.String(25), nullable=False)
    age = db.Column(db.Integer, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    assessments = db.relationship(
        "HealthAssessment",
        backref="patient",
        lazy=True,
        cascade="all, delete-orphan",
    )

    def set_password(self, raw_password: str) -> None:
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "patientCode": f"MM-PT-{self.id:03d}",
            "fullName": self.full_name,
            "email": self.email,
            "phone": self.phone,
            "age": self.age,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class HealthAssessment(db.Model):
    __tablename__ = "health_assessments"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id"), nullable=False, index=True
    )
    pregnancies = db.Column(db.Integer, nullable=False)
    glucose = db.Column(db.Float, nullable=False)
    blood_pressure = db.Column(db.Float, nullable=False)
    skin_thickness = db.Column(db.Float, nullable=False)
    insulin = db.Column(db.Float, nullable=False)
    bmi = db.Column(db.Float, nullable=False)
    diabetes_pedigree = db.Column(db.Float, nullable=False)
    age = db.Column(db.Integer, nullable=False)
    predicted_class = db.Column(db.Integer, nullable=True)
    risk_probability = db.Column(db.Float, nullable=True)
    result_status = db.Column(
        db.String(64), nullable=False, default="Pending ML Model"
    )
    created_at = db.Column(
        db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc)
    )

    def to_dict(self) -> dict:
        dt = self.created_at or datetime.now(timezone.utc)
        formatted_date = f"{dt.strftime('%b')} {dt.day}, {dt.year}"
        return {
            "id": f"ASM-{self.id:03d}",
            "numericId": self.id,
            "userId": self.user_id,
            "pregnancies": self.pregnancies,
            "glucose": self.glucose,
            "bloodPressure": self.blood_pressure,
            "skinThickness": self.skin_thickness,
            "insulin": self.insulin,
            "bmi": self.bmi,
            "diabetesPedigreeFunction": self.diabetes_pedigree,
            "age": self.age,
            "predictedClass": self.predicted_class,
            "riskProbability": self.risk_probability,
            "resultStatus": self.result_status,
            "date": formatted_date,
            "isoDate": dt.isoformat(),
            "monthKey": dt.strftime("%Y-%m"),
            "monthLabel": dt.strftime("%B %Y"),
        }
