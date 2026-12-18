import React, { useState } from 'react';
import {
  ArrowLeft,
  Activity,
  Droplets,
  HeartPulse,
  Ruler,
  Syringe,
  Scale,
  Dna,
  Calendar,
  RotateCcw,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  Info,
  Loader2,
} from 'lucide-react';
import './RiskAssessmentPage.css';

const INITIAL_VALUES = {
  pregnancies: '',
  glucose: '',
  bloodPressure: '',
  skinThickness: '',
  insulin: '',
  bmi: '',
  diabetesPedigree: '',
  age: '',
};

const ASSESSMENT_FIELDS = [
  {
    key: 'pregnancies',
    label: 'Pregnancies',
    type: 'number',
    step: '1',
    min: '0',
    max: '20',
    placeholder: 'Enter number of pregnancies (0 if none)',
    helper: 'Total number of pregnancies (enter 0 if not applicable).',
    icon: Activity,
    group: 'step1',
  },
  {
    key: 'age',
    label: 'Age (years)',
    type: 'number',
    step: '1',
    min: '1',
    max: '120',
    placeholder: 'Enter your age in years',
    helper: 'Patient age in completed years.',
    icon: Calendar,
    group: 'step1',
  },
  {
    key: 'bloodPressure',
    label: 'Blood Pressure (mmHg)',
    type: 'number',
    step: '1',
    min: '20',
    max: '220',
    placeholder: 'Enter diastolic blood pressure',
    helper: 'Diastolic blood pressure reading measured in mmHg.',
    icon: HeartPulse,
    group: 'step1',
  },
  {
    key: 'bmi',
    label: 'Body Mass Index (BMI)',
    type: 'number',
    step: '0.1',
    min: '10',
    max: '70',
    placeholder: 'Enter BMI (kg/m²)',
    helper: 'Weight in kg divided by height in meters squared.',
    icon: Scale,
    group: 'step1',
  },
  {
    key: 'glucose',
    label: 'Glucose Level (mg/dL)',
    type: 'number',
    step: '1',
    min: '1',
    max: '400',
    placeholder: 'Enter plasma glucose level',
    helper: '2-hour plasma glucose concentration from a tolerance test.',
    icon: Droplets,
    group: 'step2',
  },
  {
    key: 'insulin',
    label: 'Insulin Level (µU/mL)',
    type: 'number',
    step: '1',
    min: '0',
    max: '900',
    placeholder: 'Enter serum insulin level',
    helper: '2-hour serum insulin concentration measured in µU/mL.',
    icon: Syringe,
    group: 'step2',
  },
  {
    key: 'skinThickness',
    label: 'Skin Thickness (mm)',
    type: 'number',
    step: '1',
    min: '0',
    max: '100',
    placeholder: 'Enter triceps skinfold thickness',
    helper: 'Triceps skinfold thickness in millimeters.',
    icon: Ruler,
    group: 'step2',
  },
  {
    key: 'diabetesPedigree',
    label: 'Diabetes Pedigree Function',
    type: 'number',
    step: '0.01',
    min: '0.01',
    max: '3',
    placeholder: 'Enter pedigree score (e.g. 0.45)',
    helper: 'Genetic susceptibility score based on family diabetes history.',
    icon: Dna,
    group: 'step2',
  },
];

function RiskAssessmentPage({
  initialValues,
  savedPayload = null,
  onBackToDashboard,
  onSaveDraft,
  onSubmitSuccess,
}) {
  const [formValues, setFormValues] = useState(initialValues || INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [submittedPayload, setSubmittedPayload] = useState(savedPayload);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const step1Keys = ['pregnancies', 'age', 'bloodPressure', 'bmi'];
  const step2Keys = ['glucose', 'insulin', 'skinThickness', 'diabetesPedigree'];

  const step1Complete = step1Keys.every((k) => String(formValues[k]).trim() !== '');
  const step2Complete = step2Keys.every((k) => String(formValues[k]).trim() !== '');

  let currentStep = 1;
  if (submittedPayload) {
    currentStep = 3;
  } else if (step1Complete && step2Complete) {
    currentStep = 3;
  } else if (step1Complete) {
    currentStep = 2;
  }

  const filledCount = Object.values(formValues).filter((val) => String(val).trim() !== '').length;

  const handleChange = (key, value) => {
    const updated = { ...formValues, [key]: value };
    setFormValues(updated);
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
    if (submittedPayload) {
      setSubmittedPayload(null);
    }
    if (onSaveDraft) {
      onSaveDraft(updated);
    }
  };

  const validate = () => {
    const nextErrors = {};

    const checkNumber = (key, label, min, max, integerOnly = false) => {
      const raw = String(formValues[key]).trim();
      if (raw === '') {
        nextErrors[key] = `${label} is required.`;
        return;
      }
      const num = Number(raw);
      if (Number.isNaN(num)) {
        nextErrors[key] = `Please enter a valid number for ${label}.`;
        return;
      }
      if (integerOnly && !Number.isInteger(num)) {
        nextErrors[key] = `${label} must be a whole number.`;
        return;
      }
      if (num < min || num > max) {
        nextErrors[key] = `${label} must be between ${min} and ${max}.`;
      }
    };

    checkNumber('pregnancies', 'Pregnancies', 0, 20, true);
    checkNumber('glucose', 'Glucose Level', 1, 400);
    checkNumber('bloodPressure', 'Blood Pressure', 20, 220);
    checkNumber('skinThickness', 'Skin Thickness', 0, 100);
    checkNumber('insulin', 'Insulin Level', 0, 900);
    checkNumber('bmi', 'Body Mass Index (BMI)', 10, 70);
    checkNumber('diabetesPedigree', 'Diabetes Pedigree Function', 0.01, 3);
    checkNumber('age', 'Age', 1, 120, true);

    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    setSubmitError(null);

    if (Object.keys(validationErrors).length > 0) {
      setSubmittedPayload(null);
      return;
    }

    const structuredPayload = {
      Pregnancies: Number(formValues.pregnancies),
      Glucose: Number(formValues.glucose),
      BloodPressure: Number(formValues.bloodPressure),
      SkinThickness: Number(formValues.skinThickness),
      Insulin: Number(formValues.insulin),
      BMI: Number(formValues.bmi),
      DiabetesPedigreeFunction: Number(formValues.diabetesPedigree),
      Age: Number(formValues.age),
    };

    const mapBackendErrors = (rawErrors) => {
      if (!rawErrors || typeof rawErrors !== 'object') return {};
      const keyMap = {
        Pregnancies: 'pregnancies',
        Glucose: 'glucose',
        BloodPressure: 'bloodPressure',
        SkinThickness: 'skinThickness',
        Insulin: 'insulin',
        BMI: 'bmi',
        DiabetesPedigreeFunction: 'diabetesPedigree',
        Age: 'age',
      };
      const mapped = {};
      Object.entries(rawErrors).forEach(([k, msg]) => {
        mapped[keyMap[k] || k] = msg;
      });
      return mapped;
    };

    if (onSubmitSuccess) {
      setIsSubmitting(true);
      try {
        await onSubmitSuccess(structuredPayload);
        setSubmittedPayload(structuredPayload);
      } catch (err) {
        if (err.fieldErrors) {
          setErrors(mapBackendErrors(err.fieldErrors));
        }
        setSubmitError(
          err.message || 'Could not generate prediction. Please try again.'
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setSubmittedPayload(structuredPayload);
    if (onSaveDraft) {
      onSaveDraft(formValues, structuredPayload);
    }
  };

  const handleReset = () => {
    setFormValues(INITIAL_VALUES);
    setErrors({});
    setSubmitError(null);
    setSubmittedPayload(null);
    if (onSaveDraft) {
      onSaveDraft(INITIAL_VALUES, null);
    }
  };

  const renderFieldCard = (field) => {
    const Icon = field.icon;
    const hasError = Boolean(errors[field.key]);

    return (
      <div key={field.key} className={`ra-field-box ${hasError ? 'has-error' : ''}`}>
        <label htmlFor={`ra-${field.key}`} className="ra-field-label">
          <span className="ra-field-icon" aria-hidden="true">
            <Icon size={17} />
          </span>
          <span>{field.label}</span>
        </label>

        <input
          id={`ra-${field.key}`}
          type={field.type}
          step={field.step}
          min={field.min}
          max={field.max}
          placeholder={field.placeholder}
          value={formValues[field.key]}
          onChange={(e) => handleChange(field.key, e.target.value)}
          aria-invalid={hasError}
          aria-describedby={`ra-${field.key}-help`}
          autoComplete="off"
        />

        <p id={`ra-${field.key}-help`} className="ra-field-helper">
          {field.helper}
        </p>

        {hasError && (
          <span className="ra-field-error" role="alert">
            {errors[field.key]}
          </span>
        )}
      </div>
    );
  };

  const steps = [
    { num: 1, title: 'Patient Vitals & Basics', done: step1Complete },
    { num: 2, title: 'Clinical & Metabolic Labs', done: step2Complete },
    { num: 3, title: 'Ready for AI Assessment', done: Boolean(submittedPayload) },
  ];

  return (
    <div className="ra-page animate-fade-up">
      {/* Top Header Banner */}
      <div className="ra-hero-card">
        <div className="ra-hero-top">
          <button
            type="button"
            className="ra-back-link"
            onClick={onBackToDashboard}
          >
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </button>

          <span className="ra-progress-count">
            {filledCount} / 8 Fields Completed
          </span>
        </div>

        <div className="ra-hero-body">
          <div className="ra-hero-icon" aria-hidden="true">
            <ClipboardCheck size={26} />
          </div>
          <div>
            <h1 className="ra-title">Diabetes Risk Assessment</h1>
            <p className="ra-subtitle">
              Enter your health information to assess your diabetes risk.
            </p>
          </div>
        </div>
      </div>

      {/* Assessment Step Progress Indicator */}
      <div className="ra-stepper-card" aria-label="Assessment progress">
        <div className="ra-stepper-list">
          {steps.map((step, idx) => {
            const isActive = currentStep === step.num;
            const isCompleted = step.done && !isActive;

            return (
              <React.Fragment key={step.num}>
                <div
                  className={`ra-step-item ${isActive ? 'active' : ''} ${
                    isCompleted ? 'completed' : ''
                  }`}
                >
                  <span className="ra-step-circle">
                    {isCompleted ? <CheckCircle2 size={16} /> : step.num}
                  </span>
                  <div className="ra-step-text">
                    <span className="ra-step-kicker">Step {step.num}</span>
                    <strong className="ra-step-label">{step.title}</strong>
                  </div>
                </div>
                {idx < steps.length - 1 && (
                  <div
                    className={`ra-step-connector ${step.done ? 'filled' : ''}`}
                    aria-hidden="true"
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main White Form Card */}
      <form className="ra-form-card" onSubmit={handleSubmit} noValidate>
        {/* Group 1: Patient Measurements & Baseline */}
        <div className="ra-section-block">
          <div className="ra-section-head">
            <span className="ra-section-badge">Step 1</span>
            <div>
              <h2 className="ra-section-title">Patient Measurements &amp; Baseline</h2>
              <p className="ra-section-desc">
                Core demographic and physical health indicators.
              </p>
            </div>
          </div>

          <div className="ra-fields-grid">
            {ASSESSMENT_FIELDS.filter((f) => f.group === 'step1').map(renderFieldCard)}
          </div>
        </div>

        <div className="ra-divider" />

        {/* Group 2: Clinical & Metabolic Indicators */}
        <div className="ra-section-block">
          <div className="ra-section-head">
            <span className="ra-section-badge">Step 2</span>
            <div>
              <h2 className="ra-section-title">Clinical &amp; Metabolic Indicators</h2>
              <p className="ra-section-desc">
                Laboratory measurements and hereditary risk markers.
              </p>
            </div>
          </div>

          <div className="ra-fields-grid">
            {ASSESSMENT_FIELDS.filter((f) => f.group === 'step2').map(renderFieldCard)}
          </div>
        </div>

        {/* Form Actions */}
        <div className="ra-actions-bar">
          <div className="ra-actions-group">
            <button
              type="submit"
              className="ra-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 size={18} className="ra-spin" />
              ) : (
                <ClipboardCheck size={18} />
              )}
              <span>{isSubmitting ? 'Analyzing Risk...' : 'Submit Assessment'}</span>
            </button>

            <button
              type="button"
              className="ra-reset-btn"
              onClick={handleReset}
              disabled={isSubmitting}
            >
              <RotateCcw size={16} />
              <span>Reset Form</span>
            </button>
          </div>

          <span className="ra-backend-note">
            <ShieldCheck size={15} />
            <span>Connected to MediMitra ML Prediction API</span>
          </span>
        </div>

        {/* Loading Indicator Banner */}
        {isSubmitting && (
          <div className="ra-alert-banner loading" role="status">
            <Loader2 size={18} className="ra-alert-icon ra-spin" />
            <div>
              <strong>Running Diabetes Risk Assessment</strong>
              <p>Sending your health measurements to the MediMitra ML model...</p>
            </div>
          </div>
        )}

        {/* Validation Summary or Server Error */}
        {submitError && (
          <div className="ra-alert-banner error" role="alert">
            <Info size={18} className="ra-alert-icon" />
            <div>
              <strong>Submission Error</strong>
              <p>{submitError}</p>
            </div>
          </div>
        )}

        {Object.values(errors).some(Boolean) && !submitError && (
          <div className="ra-alert-banner error" role="alert">
            <Info size={18} className="ra-alert-icon" />
            <div>
              <strong>Please complete all required health fields</strong>
              <p>Review the highlighted inputs above and enter valid clinical values.</p>
            </div>
          </div>
        )}

        {submittedPayload && (
          <div className="ra-alert-banner success" role="status">
            <CheckCircle2 size={19} className="ra-alert-icon" />
            <div className="ra-success-body">
              <strong>Assessment Information Validated &amp; Saved Locally</strong>
              <p>
                All 8 clinical parameters have been verified and structured for future API
                submission. No ML risk prediction or percentage is generated yet until the
                backend model is connected.
              </p>
              <div className="ra-summary-chips">
                <span>Glucose: {submittedPayload.glucose} mg/dL</span>
                <span>BP: {submittedPayload.bloodPressure} mmHg</span>
                <span>BMI: {submittedPayload.bmi}</span>
                <span>Age: {submittedPayload.age} yrs</span>
                <span>Insulin: {submittedPayload.insulin} µU/mL</span>
                <span>Pedigree: {submittedPayload.diabetesPedigreeFunction}</span>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

export default RiskAssessmentPage;
