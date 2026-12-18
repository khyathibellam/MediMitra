# MediMitra Diabetes Risk Assessment — Model Evaluation Report

## 1. Dataset & Preprocessing Summary
- **Dataset rows**: 768 (Duplicates: 0)
- **Class distribution (`Outcome`)**: Non-Diabetic (`0`) = 500, Diabetic (`1`) = 268
- **Invalid medical zeros handled inside training-only pipeline**: {'Glucose': 5, 'BloodPressure': 35, 'SkinThickness': 227, 'Insulin': 374, 'BMI': 11}
- **Train/Test split**: Stratified 80% train / 20% test (`random_state=42`)
- **Imbalance handling**: `class_weight='balanced'` on Logistic Regression, Decision Tree, Random Forest, and SVM; distance weighting (`weights='distance'`) on KNN.
- **Data leakage prevention**: Median zero-imputation and `StandardScaler` are encapsulated inside `sklearn.pipeline.Pipeline` and fitted strictly on training data.

## 2. Held-Out Test Set Model Comparison

| Model | Accuracy | Precision | Recall (Diabetic) | F1-Score | ROC-AUC | FP | FN | CV Recall (5-Fold) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Random Forest | 0.7338 | 0.6000 | 0.7222 | 0.6555 | 0.8228 | 26 | 15 | 0.7148 |
| Support Vector Machine | 0.7273 | 0.5909 | 0.7222 | 0.6500 | 0.8139 | 27 | 15 | 0.7617 |
| Logistic Regression | 0.7338 | 0.6032 | 0.7037 | 0.6496 | 0.8126 | 25 | 16 | 0.7010 |
| Decision Tree | 0.7273 | 0.6000 | 0.6667 | 0.6316 | 0.7935 | 24 | 18 | 0.7481 |
| K-Nearest Neighbors | 0.7338 | 0.6327 | 0.5741 | 0.6019 | 0.7944 | 18 | 23 | 0.5704 |

## 3. Selected Model & Rationale
- **Selected Model**: **Random Forest**
- **Diabetic Recall (Test)**: `0.7222` (missed cases FN = `15`)
- **Precision / False Positives**: Precision = `0.6000` (FP = `26`)
- **F1-Score / ROC-AUC / Accuracy**: F1 = `0.6555`, ROC-AUC = `0.8228`, Accuracy = `0.7338`
- **Why Selected**: Rather than picking solely by accuracy, selection uses a weighted clinical screening score (`0.40*Recall + 0.30*F1 + 0.20*ROC-AUC + 0.10*Precision`) prioritizing high sensitivity (recall) for diabetic patients while keeping false positives and overall discrimination balanced.

## 4. Known Limitations
- The Pima Indians Diabetes Dataset contains only 768 samples from female patients of Pima Indian heritage aged 21+, so generalization to broader demographics requires external clinical validation.
- Nearly half of `Insulin` (374/768) and ~30% of `SkinThickness` (227/768) entries are recorded as `0` and imputed via training medians, which reduces precision for those two features.
- Outputs are screening risk probabilities intended solely for educational/preventive monitoring and **not** a medical diagnosis.
