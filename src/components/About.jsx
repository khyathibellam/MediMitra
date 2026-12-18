import React from 'react';
import {
  Stethoscope,
  HeartPulse,
  Activity,
  FileText,
  CheckCircle2,
} from 'lucide-react';
import './About.css';

const pillars = [
  {
    icon: Stethoscope,
    title: 'Clinical Interpretability First',
    text: 'Structured so every future diabetes risk indicator is paired with clear, understandable contributing factors.',
  },
  {
    icon: HeartPulse,
    title: 'Integrated Heart & Metabolic Tracking',
    text: 'Monitors key vitals including blood pressure, fasting glucose, and body mass index in one calm workspace.',
  },
  {
    icon: FileText,
    title: 'Patient-Ready Health Reports',
    text: 'Clean visual layouts make health summaries easy to review during doctor consultations.',
  },
];

function About({ onGetStarted }) {
  return (
    <section className="section about-section" id="about">
      <div className="container about-grid">
        {/* Left Clinical Architecture Summary Card */}
        <div className="about-card">
          <div className="about-card-head">
            <span className="about-card-badge">
              <Activity size={14} />
              <span>Healthcare Platform Overview</span>
            </span>
            <h3>Designed Like a Modern Patient Monitoring System</h3>
          </div>

          <p className="about-card-copy">
            MediMitra bridges preventive health awareness and clinical clarity. Instead of
            overwhelming patients with raw data or opaque scores, the system organizes vitals and
            future AI explanations into a trustworthy medical interface.
          </p>

          <ul className="about-checklist">
            <li>
              <CheckCircle2 size={17} className="check-icon" />
              <span>Dedicated vitals &amp; metabolic parameter entry</span>
            </li>
            <li>
              <CheckCircle2 size={17} className="check-icon" />
              <span>Structured longitudinal trend visualization</span>
            </li>
            <li>
              <CheckCircle2 size={17} className="check-icon" />
              <span>Explainable AI report layout ready for ML integration</span>
            </li>
          </ul>
        </div>

        {/* Right Narrative */}
        <div className="about-content">
          <span className="section-eyebrow">About MediMitra</span>
          <h2 className="section-title">
            Transparent Diabetes Risk Awareness &amp; Patient Monitoring
          </h2>
          <p className="about-paragraph">
            <strong>MediMitra</strong> (Explainable AI-Based Diabetes Risk Assessment and Patient
            Health Monitoring System) is designed for early preventive care and clear doctor-patient
            communication. Every screen prioritizes readability, clinical trust, and calm
            navigation across desktop and mobile devices.
          </p>

          <div className="about-pillars">
            {pillars.map((pillar) => {
              const PillarIcon = pillar.icon;
              return (
                <div key={pillar.title} className="pillar-row">
                  <div className="pillar-icon-box" aria-hidden="true">
                    <PillarIcon size={19} />
                  </div>
                  <div>
                    <h3 className="pillar-title">{pillar.title}</h3>
                    <p className="pillar-text">{pillar.text}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <button type="button" className="btn btn-primary" onClick={onGetStarted}>
            Open Patient Dashboard
          </button>
        </div>
      </div>
    </section>
  );
}

export default About;
