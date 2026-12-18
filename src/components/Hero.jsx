import React from 'react';
import {
  ArrowRight,
  Stethoscope,
  HeartPulse,
  Activity,
  FileText,
  ClipboardCheck,
  ShieldCheck,
} from 'lucide-react';
import './Hero.css';

function Hero({ onGetStarted, onLearnMore }) {
  return (
    <section className="hero-section" id="home">
      <div className="container hero-grid">
        {/* Left Clinical Copy */}
        <div className="hero-content animate-fade-up">
          <div className="hero-badge">
            <Stethoscope size={15} />
            <span>Explainable AI Diabetes &amp; Patient Monitoring</span>
          </div>

          <h1 className="hero-title">Your Health, Our Priority</h1>

          <p className="hero-subtitle">
            MediMitra helps patients and healthcare teams understand diabetes risk through
            structured clinical monitoring and transparent, explainable AI insights—built for
            reliable preventive care.
          </p>

          <div className="hero-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={onGetStarted}>
              <span>Get Started</span>
              <ArrowRight size={18} />
            </button>
            <button type="button" className="btn btn-secondary btn-lg" onClick={onLearnMore}>
              <span>Explore Clinical Features</span>
            </button>
          </div>

          <div className="hero-trust-strip">
            <div className="trust-cell">
              <ClipboardCheck size={17} className="trust-icon" />
              <span>Structured Health Assessment</span>
            </div>
            <div className="trust-cell">
              <HeartPulse size={17} className="trust-icon" />
              <span>Continuous Vitals Monitoring</span>
            </div>
            <div className="trust-cell">
              <FileText size={17} className="trust-icon" />
              <span>Explainable Clinical Reports</span>
            </div>
          </div>
        </div>

        {/* Right Clinical Illustration: Hospital-Grade Medical Dashboard Graphic */}
        <div className="hero-visual animate-fade-up" style={{ animationDelay: '0.08s' }}>
          <div className="clinical-panel">
            {/* Panel Top Application Bar */}
            <div className="clinical-panel-bar">
              <div className="panel-bar-left">
                <div className="doctor-badge" aria-hidden="true">
                  <Stethoscope size={18} />
                </div>
                <div>
                  <span className="panel-bar-kicker">MediMitra Patient Monitor</span>
                  <h2 className="panel-bar-title">Clinical Health Overview</h2>
                </div>
              </div>
              <span className="panel-status-tag">
                <ShieldCheck size={13} />
                <span>UI Preview</span>
              </span>
            </div>

            {/* Vital Sign Tiles */}
            <div className="clinical-vitals-row">
              <div className="clinical-vital-tile">
                <div className="tile-head">
                  <span>Fasting Glucose</span>
                  <Activity size={15} className="tile-icon primary" />
                </div>
                <strong className="tile-value tabular-nums">98 mg/dL</strong>
                <span className="tile-sub">Sample Reference</span>
              </div>

              <div className="clinical-vital-tile">
                <div className="tile-head">
                  <span>Heart &amp; BP</span>
                  <HeartPulse size={15} className="tile-icon teal" />
                </div>
                <strong className="tile-value tabular-nums">118 / 76</strong>
                <span className="tile-sub">mm Hg • Normal</span>
              </div>

              <div className="clinical-vital-tile">
                <div className="tile-head">
                  <span>Body Mass Index</span>
                  <ClipboardCheck size={15} className="tile-icon primary" />
                </div>
                <strong className="tile-value tabular-nums">23.4</strong>
                <span className="tile-sub">kg/m² • Sample</span>
              </div>
            </div>

            {/* Crisp Clinical Telemetry Waveform Graphic */}
            <div className="clinical-waveform-card">
              <div className="waveform-header">
                <div>
                  <span className="waveform-title">Patient Metabolic &amp; Glucose Telemetry</span>
                  <span className="waveform-meta">7-Day Monitoring Rhythm (Sample View)</span>
                </div>
                <span className="waveform-legend">
                  <span className="legend-dot" />
                  <span>Trend Line</span>
                </span>
              </div>

              <svg
                className="waveform-svg"
                viewBox="0 0 420 120"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="Clinical patient health monitoring chart"
              >
                {/* Clean Hospital Grid */}
                <line x1="12" y1="24" x2="408" y2="24" stroke="#C7E7F7" strokeDasharray="3 4" />
                <line x1="12" y1="58" x2="408" y2="58" stroke="#C7E7F7" strokeDasharray="3 4" />
                <line x1="12" y1="92" x2="408" y2="92" stroke="#C7E7F7" strokeDasharray="3 4" />

                {/* Secondary Reference Line */}
                <path
                  d="M16 74 L82 68 L148 72 L214 64 L280 68 L346 60 L404 62"
                  stroke="#42D6D9"
                  strokeWidth="1.8"
                  strokeDasharray="4 4"
                  opacity="0.8"
                />

                {/* Primary Monitoring Line */}
                <path
                  d="M16 82 L82 64 L148 70 L214 48 L280 54 L346 38 L404 42"
                  stroke="#075B91"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Data Nodes */}
                <circle cx="82" cy="64" r="4" fill="#FFFFFF" stroke="#168BC0" strokeWidth="2.2" />
                <circle cx="148" cy="70" r="4" fill="#FFFFFF" stroke="#168BC0" strokeWidth="2.2" />
                <circle cx="214" cy="48" r="4" fill="#FFFFFF" stroke="#168BC0" strokeWidth="2.2" />
                <circle cx="280" cy="54" r="4" fill="#FFFFFF" stroke="#168BC0" strokeWidth="2.2" />
                <circle cx="346" cy="38" r="4" fill="#FFFFFF" stroke="#168BC0" strokeWidth="2.2" />
                <circle cx="404" cy="42" r="5" fill="#42D6D9" stroke="#063B67" strokeWidth="2" />
              </svg>
            </div>

            {/* Clinical Report Footer Bar */}
            <div className="clinical-report-bar">
              <div className="report-bar-icon" aria-hidden="true">
                <FileText size={16} />
              </div>
              <div className="report-bar-text">
                <strong>Explainable Assessment Report</strong>
                <span>Prepared for transparent clinical factor review once AI engine connects.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
