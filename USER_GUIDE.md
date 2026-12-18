# MediMitra – Patient & User Guide

> **Important Educational Disclaimer:** MediMitra is an educational diabetes risk-screening and patient health monitoring prototype. Predictions and SHAP explanations help illustrate how statistical patterns relate to submitted measurements. They are **not** a medical diagnosis, and should **not** replace consultation with a qualified healthcare professional.

This guide explains how to register an account, log in, navigate the Patient Dashboard, submit a diabetes risk assessment, interpret your ML prediction and SHAP explanations, and manage your saved Health History.

---

## 1. Exploring the MediMitra Homepage

When you open MediMitra in your browser (by default `http://localhost:5173`), you will see the public landing portal:
- **Navigation Bar:** Provides links to **Home**, **Dashboard**, **About**, and a **Login** button.
- **Hero Section ("Your Health, Our Priority"):** Introduces MediMitra's diabetes risk screening workflow with a **Get Started** button (opens the Patient Dashboard if already signed in, or redirects to the **Login** page with a prompt to sign in when not authenticated) and an **Explore Clinical Features** button.
- **Features & About Sections:** Highlights **AI-Based Risk Assessment**, **Health Monitoring**, and **Explainable Results** powered by SHAP.

---

## 2. Creating a Patient Account (Registration)

1. Click **Login** in the navigation bar (or **Get Started** on the homepage, which takes you to the **Login** page when signed out), then click **Create a new account** at the bottom of the Login card.
2. Fill in all required registration fields (all inputs start empty):
   - **Full Name:** Your full name (2–120 characters).
   - **Email Address:** A valid email address (used for logging in; must be unique).
   - **Phone Number:** 10 to 15 digits (spaces, hyphens, or leading `+` allowed).
   - **Age:** Your age in whole years (`1` to `120`).
   - **Password:** Minimum `8` characters.
   - **Confirm Password:** Must match your chosen password.
3. Click **Create Account**.
4. Once your account is created in the SQLite database, you are redirected to the Login page where you can sign in with your credentials.

---

## 3. Logging In to Your Patient Portal

1. On the **Login** page, enter your registered **Email Address** and **Password**.
2. Use the eye icon inside the password input if you want to toggle password visibility.
3. *(Optional)* Check **Remember me** to keep your signed authentication token in `localStorage` for up to 7 days (otherwise the session token is stored in `sessionStorage` for 24 hours).
4. Note: Clicking **Forgot password?** displays an informational prototype notice because email-based password recovery is not configured in this local version.
5. Click **Login**. You will be taken directly to your **Patient Dashboard**.

---

## 4. Using the Patient Dashboard

The **Patient Dashboard** displays your personalized health overview:
- **Left Sidebar Navigation:**
  - **Dashboard:** Overview cards, quick **Start Assessment** card, and recent assessment history table.
  - **Risk Assessment:** Opens the 8-feature Diabetes Risk Assessment form.
  - **Health History:** Full searchable and filterable history of all your saved assessments.
  - **My Profile:** Displays your registered **Patient ID** (e.g., `MM-PT-001`), full name, email address, phone number, age, and total assessments.
  - **Settings:** Displays **Portal Settings** (*Assessment Reminders*, *Weekly Health Summary*, and *Preferred Glucose Unit* `mg/dL` / `mmol/L`). Note that these are **session-only UI display preferences**—they are not persisted to SQLite, and changing the display unit option does not convert the `mg/dL` assessment inputs required by the ML API.
  - **Logout:** Clears your authentication token and safely ends your session.
- **Top Bar:** Includes mobile sidebar toggle, quick **Home** link, notifications bell, and your patient avatar/name.
- **Overview Cards:** Summarizes your **Last Risk Assessment**, **Total Assessments**, and **Health Monitoring Status**.
- **Recent Assessment History Table:** Shows your latest saved assessments on the Dashboard where clicking **View Details** opens a summary modal containing a **View SHAP Explanation** button.

---

## 5. Completing a Diabetes Risk Assessment

1. Click **Start Assessment** on the Dashboard card (or select **Risk Assessment** in the sidebar).
2. Review the 3-step progress indicator (**Step 1: Patient Vitals & Basics**, **Step 2: Clinical & Metabolic Labs**, **Step 3: Ready for AI Assessment**) alongside the `X / 8 Fields Completed` counter, and fill out the **8 clinical health measurements** organized across two form sections:
   - **Pregnancies:** Whole number (`0` to `20`; enter `0` if not applicable).
   - **Age (years):** Whole number (`1` to `120`).
   - **Blood Pressure (mmHg):** Diastolic reading (`20` to `220`).
   - **Body Mass Index (BMI):** Weight in kg divided by height in m² (`10` to `70`).
   - **Glucose Level (mg/dL):** 2-hour plasma glucose concentration (`1` to `400`).
   - **Insulin Level (µU/mL):** Serum insulin level (`0` to `900`; enter `0` if unavailable—the model imputes `0` using the training median).
   - **Skin Thickness (mm):** Triceps skinfold thickness (`0` to `100`; enter `0` if unavailable—imputed to training median).
   - **Diabetes Pedigree Function:** Genetic risk score (`0.01` to `3`).
3. You can click **Reset Form** at any time to clear all inputs.
4. Click **Submit Assessment**. While processing:
   - A loading indicator appears as MediMitra validates inputs, queries `POST /api/predict`, computes SHAP explanations via `POST /api/explain`, and saves the assessment to your account (`POST /api/assessments`).
   - If any input is missing or outside allowed ranges, inline validation highlights which field needs correction.

---

## 6. Understanding Your Results & SHAP Explanations

The **Your Health Assessment** results page presents your genuine backend prediction and Explainable AI breakdown:

### 6.1 Prediction Summary Card
- **Diabetes Risk Status:** Displays `Diabetic Risk` (`predictedClass: 1`) or `Non-Diabetic Risk` (`predictedClass: 0`) from the saved **Random Forest** pipeline.
- **Risk Probability:** The model's estimated probability (percentage from `0%` to `100%`) along with the visual risk bar.
- **Assessment Date & Submitted Values:** Confirms the exact measurements you entered (`Glucose`, `Blood Pressure`, `BMI`, `Age`, `Insulin Level`, `Pregnancies`, etc.).

### 6.2 How to Read SHAP Explainability ("Why the Model Predicted This")
MediMitra uses **SHAP (SHapley Additive exPlanations)** on the probability scale starting from the model's training baseline (**38.3%** average training-sample baseline risk):
- **Top Influential Factors:** Highlights the 3 features that shifted your prediction most strongly away from the baseline.
- **Factors Increasing Estimated Risk (`+`, positive SHAP value):** Features shown in warm/rose indicators pushed the model's estimated probability *higher* than the 38.3% baseline.
- **Factors Decreasing Estimated Risk (`-`, negative SHAP value):** Features shown in teal/blue indicators pulled the model's estimated probability *lower* than the 38.3% baseline.
- **Plain-Language Descriptions:** Every feature includes a readable sentence explaining the magnitude in percentage points (for example, `+5.8 percentage points vs. baseline`). If `Insulin` or `SkinThickness` was entered as `0`, a note reminds you that the pipeline imputed it with the training median.

> **Important Note on Causation:** A positive or negative SHAP contribution reflects **how the statistical model weighted that number**, *not* a biological cause or medical diagnosis.

### 6.3 Next Actions on the Results Page
- **View Health History:** Opens your full saved record list.
- **Retake Assessment:** Clears the form and opens a fresh empty **Diabetes Risk Assessment** form for a new entry.
- **Back to Dashboard:** Returns to the main Dashboard overview.

---

## 7. Managing Your Health History

Open **Health History** from the sidebar or Results page to review past screenings stored securely in SQLite:
- **Summary Cards:** Shows your **Total Assessments**, **Latest Assessment** status, and **Last Assessment Date**.
- **Search & Filter:**
  - Type a date or month text (e.g., `Dec 10` or `2026-12`) in the **Search by date** box.
  - Use the **Filter by month** dropdown to view records from a specific month.
- **View Details & Past SHAP Explanations:**
  - Click **View Details** on any row (either in **Health History** or in **Dashboard → Recent Assessment History**) to open the detailed modal showing your submitted inputs, timestamp, and saved ML prediction.
  - Click **View SHAP Explanation** inside the details modal to load the individual SHAP breakdown for that historical record via `GET /api/assessments/<id>/explain`.
- **Delete Record:** Click the **Delete** button on any row in **Health History** if you wish to permanently remove that assessment from your records.
- **Privacy Guarantee:** Only you can view or delete your own records; another logged-in patient cannot access your assessment IDs.
