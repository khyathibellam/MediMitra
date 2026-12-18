import React from 'react';
import {
  ArrowLeft,
  Activity,
  Droplets,
  HeartPulse,
  Scale,
  Syringe,
  Calendar,
  FileCheck2,
  History,
  RotateCcw,
  LayoutDashboard,
  ShieldAlert,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import './RiskAssessmentResultsPage.css';

function RiskAssessmentResultsPage({
  submittedData,
  predictionResult,
  explanationData = null,
  explanationError = null,
  assessmentDate,
  saveWarning = null,
  onViewHistory,
  onRetakeAssessment,
  onBackToDashboard,
}) {
  const formattedDate =
    assessmentDate ||
    new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  const getVal = (pascalKey, camelKey) => {
    if (!submittedData) return undefined;
    if (submittedData[pascalKey] !== undefined) return submittedData[pascalKey];
    return submittedData[camelKey];
  };

  const glucoseVal = getVal('Glucose', 'glucose');
  const bpVal = getVal('BloodPressure', 'bloodPressure');
  const bmiVal = getVal('BMI', 'bmi');
  const ageVal = getVal('Age', 'age');
  const insulinVal = getVal('Insulin', 'insulin');
  const pregVal = getVal('Pregnancies', 'pregnancies');

  const summaryItems = [
    {
      label: 'Glucose Level',
      value: glucoseVal !== undefined ? `${glucoseVal} mg/dL` : 'Not provided',
      icon: Droplets,
    },
    {
      label: 'Blood Pressure',
      value: bpVal !== undefined ? `${bpVal} mmHg` : 'Not provided',
      icon: HeartPulse,
    },
    {
      label: 'BMI',
      value: bmiVal !== undefined ? `${bmiVal} kg/m²` : 'Not provided',
      icon: Scale,
    },
    {
      label: 'Age',
      value: ageVal !== undefined ? `${ageVal} years` : 'Not provided',
      icon: Calendar,
    },
    {
      label: 'Insulin Level',
      value: insulinVal !== undefined ? `${insulinVal} µU/mL` : 'Not provided',
      icon: Syringe,
    },
    {
      label: 'Pregnancies',
      value: pregVal !== undefined ? `${pregVal}` : 'Not provided',
      icon: Activity,
    },
  ];

  const hasPrediction =
    predictionResult !== null &&
    predictionResult !== undefined &&
    predictionResult.predictedClass !== undefined;

  const hasProbability =
    hasPrediction &&
    predictionResult.probability !== null &&
    predictionResult.probability !== undefined;

  const probabilityPercent = hasProbability
    ? (predictionResult.probability * 100).toFixed(1)
    : null;

  const markerLeftPercent = hasProbability
    ? Math.min(97, Math.max(3, predictionResult.probability * 100))
    : 50;

  const isPositiveRisk = hasPrediction && predictionResult.predictedClass === 1;

  const contributions = Array.isArray(explanationData?.contributions)
    ? explanationData.contributions
    : [];

  const maxAbsShap = contributions.reduce(
    (maxVal, item) => (item.absImpact > maxVal ? item.absImpact : maxVal),
    0.01
  );

  return (
    <div className="rar-page animate-fade-up">
      {/* 1. Results Page Header */}
      <div className="rar-header-card">
        <div className="rar-header-top">
          <button
            type="button"
            className="rar-header-back-btn"
            onClick={onBackToDashboard}
          >
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </button>

          <span className="rar-status-chip">
            <Cpu size={14} />
            <span>
              {hasPrediction
                ? `${predictionResult.modelName || 'ML Model'} Result`
                : 'No Prediction Returned'}
            </span>
          </span>
        </div>

        <div className="rar-header-body">
          <div className="rar-header-icon" aria-hidden="true">
            <FileCheck2 size={26} />
          </div>
          <div>
            <h1 className="rar-title">Your Health Assessment</h1>
            <p className="rar-subtitle">
              Here is your diabetes risk assessment summary.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Prominent White Prediction Result Card */}
      <section className="rar-result-card" aria-label="Prediction Result">
        <div className="rar-result-top">
          <div>
            <span className="rar-eyebrow">Prediction Result</span>
            <h2 className="rar-card-heading">Diabetes Risk Assessment Output</h2>
          </div>
          {hasPrediction && (
            <span
              className={`rar-pending-badge ${
                isPositiveRisk ? 'is-elevated' : 'is-low'
              }`}
            >
              {isPositiveRisk ? (
                <AlertTriangle size={14} />
              ) : (
                <CheckCircle2 size={14} />
              )}
              <span>{predictionResult.predictedLabel}</span>
            </span>
          )}
        </div>

        <div className="rar-result-grid">
          <div className="rar-result-metric">
            <span className="rar-metric-label">Diabetes Risk Status</span>
            <strong className="rar-metric-value">
              {hasPrediction
                ? `${predictionResult.predictedLabel} (Class ${predictionResult.predictedClass})`
                : 'Not Available'}
            </strong>
          </div>

          <div className="rar-result-metric">
            <span className="rar-metric-label">Risk Probability</span>
            <strong className="rar-metric-value tabular-nums">
              {hasProbability ? `${probabilityPercent}%` : 'Not available'}
            </strong>
          </div>

          <div className="rar-result-metric">
            <span className="rar-metric-label">Assessment Date</span>
            <strong className="rar-metric-value">{formattedDate}</strong>
          </div>
        </div>

        {/* Visual Risk Indicator */}
        <div className="rar-indicator-box">
          <div className="rar-indicator-labels">
            <span>Visual Risk Indicator</span>
            <span className="rar-indicator-state">
              {hasProbability
                ? `${probabilityPercent}% Diabetic Class Probability`
                : 'Probability not returned by model'}
            </span>
          </div>
          <div
            className="rar-indicator-track"
            role="img"
            aria-label={
              hasProbability
                ? `Visual risk indicator at ${probabilityPercent} percent`
                : 'Visual risk indicator unavailable'
            }
          >
            <div className="rar-indicator-segment low" />
            <div className="rar-indicator-segment moderate" />
            <div className="rar-indicator-segment high" />
            {hasProbability && (
              <div
                className="rar-indicator-marker"
                style={{ left: `${markerLeftPercent}%` }}
              />
            )}
          </div>
          <div className="rar-indicator-scale">
            <span>Low (0%)</span>
            <span>Moderate (50%)</span>
            <span>Elevated (100%)</span>
          </div>
        </div>

        <div className="rar-ml-notice" role="status">
          <Cpu size={18} className="rar-ml-icon" />
          <p>
            {hasPrediction
              ? predictionResult.disclaimer ||
                'Prediction generated by the trained MediMitra ML pipeline for educational screening only.'
              : 'No prediction data was returned by the server. Please submit the assessment form again.'}
          </p>
        </div>

        {saveWarning && (
          <div className="rar-save-warning" role="alert">
            <AlertTriangle size={16} />
            <span>{saveWarning}</span>
          </div>
        )}
      </section>

      {/* 3. SHAP Explainable AI Section */}
      <section className="rar-shap-card" aria-label="Explainable AI Feature Breakdown">
        <div className="rar-result-top">
          <div>
            <span className="rar-eyebrow">Explainable AI (SHAP)</span>
            <h2 className="rar-card-heading">How Your Inputs Influenced This Score</h2>
          </div>
          <span className="rar-pending-badge">
            <Sparkles size={14} />
            <span>
              {explanationData?.explainerType || 'Feature Attribution'}
            </span>
          </span>
        </div>

        {explanationData ? (
          <>
            <p className="rar-shap-summary">{explanationData.summaryText}</p>

            {/* Most Influential Features Chips */}
            {Array.isArray(explanationData.topInfluentialFeatures) &&
              explanationData.topInfluentialFeatures.length > 0 && (
                <div className="rar-top-features-bar">
                  <span className="rar-top-label">Most Influential Features:</span>
                  <div className="rar-top-chips">
                    {explanationData.topInfluentialFeatures.map((featName) => (
                      <span key={featName} className="rar-top-chip">
                        {featName}
                      </span>
                    ))}
                  </div>
                </div>
              )}

            {/* Legend */}
            <div className="rar-shap-legend">
              <span className="rar-legend-item up">
                <TrendingUp size={14} />
                <span>Associated with higher risk score (+)</span>
              </span>
              <span className="rar-legend-item down">
                <TrendingDown size={14} />
                <span>Associated with lower risk score (-)</span>
              </span>
            </div>

            {/* Individual Feature Contribution List */}
            <div className="rar-shap-list">
              {contributions.map((item) => {
                const barWidth = Math.min(
                  100,
                  Math.max(4, (item.absImpact / maxAbsShap) * 100)
                );
                const sign = item.impactPercent > 0 ? '+' : '';
                const unitText = item.unit ? ` ${item.unit}` : '';

                return (
                  <div
                    key={item.feature}
                    className={`rar-shap-row ${item.direction}`}
                  >
                    <div className="rar-shap-row-head">
                      <div className="rar-shap-name-group">
                        <strong>{item.displayName}</strong>
                        <span className="rar-shap-val">
                          Input: {item.value}
                          {unitText}
                        </span>
                      </div>

                      <span className={`rar-impact-pill ${item.direction}`}>
                        {item.direction === 'increases' ? (
                          <TrendingUp size={13} />
                        ) : item.direction === 'decreases' ? (
                          <TrendingDown size={13} />
                        ) : (
                          <Minus size={13} />
                        )}
                        <span className="tabular-nums">
                          {sign}
                          {item.impactPercent.toFixed(1)}%
                        </span>
                      </span>
                    </div>

                    <div className="rar-shap-track">
                      <div
                        className={`rar-shap-bar ${item.direction}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>

                    <p className="rar-shap-desc">{item.description}</p>
                  </div>
                );
              })}
            </div>

            <div className="rar-shap-note">
              <ShieldAlert size={16} />
              <span>{explanationData.disclaimer}</span>
            </div>
          </>
        ) : (
          <div className="rar-save-warning" role="status">
            <AlertTriangle size={16} />
            <span>
              {explanationError ||
                'Feature-level SHAP explanations are not available for this assessment.'}
            </span>
          </div>
        )}
      </section>

      {/* 4. Health Information Summary */}
      <section className="rar-summary-card" aria-label="Health Information Summary">
        <div className="rar-section-head">
          <h2 className="rar-card-heading">Health Information Summary</h2>
          <p className="rar-section-desc">
            Clinical values recorded from your submitted assessment form.
          </p>
        </div>

        <div className="rar-summary-grid">
          {summaryItems.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="rar-summary-tile">
                <div className="rar-tile-icon" aria-hidden="true">
                  <Icon size={19} />
                </div>
                <div className="rar-tile-body">
                  <span className="rar-tile-label">{item.label}</span>
                  <strong className="rar-tile-value tabular-nums">{item.value}</strong>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Health Insights Section */}
      <section className="rar-insights-card" aria-label="Understanding Your Health">
        <div className="rar-insights-icon" aria-hidden="true">
          <ShieldAlert size={22} />
        </div>
        <div>
          <h2 className="rar-insights-title">Understanding Your Health</h2>
          <p className="rar-insights-text">
            MediMitra is an educational risk-screening prototype, not a medical diagnosis tool.
            SHAP feature contributions show statistical patterns used by the machine learning
            model rather than medical causes. Please consult a qualified doctor or healthcare
            professional for clinical evaluation or medical decisions.
          </p>
        </div>
      </section>

      {/* 6. Action Buttons */}
      <div className="rar-actions-card">
        <button
          type="button"
          className="rar-action-btn"
          onClick={onViewHistory}
        >
          <History size={17} />
          <span>View Health History</span>
        </button>

        <button
          type="button"
          className="rar-action-btn"
          onClick={onRetakeAssessment}
        >
          <RotateCcw size={17} />
          <span>Retake Assessment</span>
        </button>

        <button
          type="button"
          className="rar-action-btn"
          onClick={onBackToDashboard}
        >
          <LayoutDashboard size={17} />
          <span>Back to Dashboard</span>
        </button>
      </div>
    </div>
  );
}

export default RiskAssessmentResultsPage;
