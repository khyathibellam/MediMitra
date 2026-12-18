import React from 'react';
import { Stethoscope, ShieldCheck } from 'lucide-react';
import './Footer.css';

function Footer({ onNavigate, onOpenLogin }) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer-wrapper">
      <div className="container footer-grid">
        {/* Brand Summary */}
        <div className="footer-brand">
          <div className="footer-logo-row">
            <span className="footer-logo-mark" aria-hidden="true">
              <Stethoscope size={19} />
            </span>
            <span className="footer-brand-name">MediMitra</span>
          </div>
          <p className="footer-brand-desc">
            Explainable AI-Based Diabetes Risk Assessment and Patient Health Monitoring System—built
            to deliver clinical clarity, preventive care insights, and trustworthy patient tracking.
          </p>
        </div>

        {/* Navigation Links */}
        <div className="footer-col">
          <h3 className="footer-heading">Portal Navigation</h3>
          <ul className="footer-links">
            <li>
              <button type="button" onClick={() => onNavigate('home')}>
                Home
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('dashboard')}>
                Dashboard
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('about')}>
                About MediMitra
              </button>
            </li>
            <li>
              <button type="button" onClick={onOpenLogin}>
                Patient &amp; Clinician Login
              </button>
            </li>
          </ul>
        </div>

        {/* Clinical Modules */}
        <div className="footer-col">
          <h3 className="footer-heading">Clinical Modules</h3>
          <ul className="footer-links static-list">
            <li>AI-Based Risk Assessment</li>
            <li>Heart &amp; Vitals Monitoring</li>
            <li>Explainable Clinical Reports</li>
            <li>Preventive Care Tracking</li>
          </ul>
        </div>

        {/* Medical Disclaimer */}
        <div className="footer-col">
          <h3 className="footer-heading">Clinical Responsibility</h3>
          <div className="footer-notice-box">
            <ShieldCheck size={18} className="footer-shield" />
            <p>
              Designed for preventive health monitoring and educational support. Always consult a
              qualified physician for clinical diagnosis or medical decisions.
            </p>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>&copy; {currentYear} MediMitra Healthcare System. All rights reserved.</p>
          <p className="footer-tech-note">Clinical Frontend Interface &bull; React &amp; Vite</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
