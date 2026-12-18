import React from 'react';
import { ClipboardCheck, HeartPulse, FileText, ArrowRight } from 'lucide-react';
import './Features.css';

const featureCards = [
  {
    id: 'risk-assessment',
    icon: ClipboardCheck,
    category: 'Health Assessment',
    title: 'AI-Based Risk Assessment',
    description:
      'Designed to evaluate key clinical and metabolic parameters—including fasting glucose, BMI, blood pressure, and family history—for early diabetes risk awareness.',
  },
  {
    id: 'health-monitoring',
    icon: HeartPulse,
    category: 'Heart & Patient Monitoring',
    title: 'Health Monitoring',
    description:
      'Organize daily patient vitals, cardiovascular markers, and longitudinal glucose trends in a structured clinical dashboard built for continuous care.',
  },
  {
    id: 'explainable-results',
    icon: FileText,
    category: 'Clinical Reports',
    title: 'Explainable Results',
    description:
      'Present transparent, factor-by-factor explanations alongside every future risk summary so patients and clinicians clearly understand what drives each report.',
  },
];

function Features({ onOpenDashboard }) {
  return (
    <section className="section features-section" id="features">
      <div className="container">
        <div className="section-header">
          <span className="section-eyebrow">Clinical Capabilities</span>
          <h2 className="section-title">Structured Healthcare Modules for Daily Clarity</h2>
          <p className="section-subtitle">
            Built with hospital-grade readability to support preventive screening, patient vitals
            tracking, and transparent clinical reporting.
          </p>
        </div>

        <div className="features-grid">
          {featureCards.map((feature, index) => {
            const IconComponent = feature.icon;
            return (
              <article
                key={feature.id}
                className="feature-card animate-fade-up"
                style={{ animationDelay: `${index * 0.08}s` }}
              >
                <div className="feature-card-top">
                  <div className="feature-icon-box" aria-hidden="true">
                    <IconComponent size={24} strokeWidth={2} />
                  </div>
                  <span className="feature-category">{feature.category}</span>
                </div>

                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>

                <button
                  type="button"
                  className="feature-link-btn"
                  onClick={onOpenDashboard}
                >
                  <span>Open in Monitoring Portal</span>
                  <ArrowRight size={15} />
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default Features;
