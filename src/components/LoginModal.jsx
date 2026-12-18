import React, { useState } from 'react';
import { X, Lock, Mail, Stethoscope, Info } from 'lucide-react';
import './LoginModal.css';

function LoginModal({ isOpen, onClose }) {
  const [role, setRole] = useState('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmittedNotice(true);
  };

  const handleClose = () => {
    setSubmittedNotice(false);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={handleClose}
    >
      <div className="modal-card animate-fade-up" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={handleClose}
          aria-label="Close login modal"
        >
          <X size={18} />
        </button>

        <div className="modal-header">
          <div className="modal-icon-badge" aria-hidden="true">
            <Stethoscope size={22} />
          </div>
          <h2 id="login-modal-title">MediMitra Portal Sign In</h2>
          <p>Access patient health monitoring and clinical assessment views.</p>
        </div>

        {/* Role Selector */}
        <div className="role-switcher" role="group" aria-label="Account role">
          <button
            type="button"
            className={`role-btn ${role === 'patient' ? 'active' : ''}`}
            onClick={() => setRole('patient')}
          >
            Patient Portal
          </button>
          <button
            type="button"
            className={`role-btn ${role === 'clinician' ? 'active' : ''}`}
            onClick={() => setRole('clinician')}
          >
            Doctor / Clinician
          </button>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <label className="login-field">
            <span>Email Address</span>
            <div className="input-with-icon">
              <Mail size={16} className="field-icon" />
              <input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </label>

          <label className="login-field">
            <span>Password</span>
            <div className="input-with-icon">
              <Lock size={16} className="field-icon" />
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </label>

          <button type="submit" className="btn btn-primary login-submit-btn">
            Sign In ({role === 'patient' ? 'Patient' : 'Clinician'})
          </button>
        </form>

        {submittedNotice && (
          <div className="login-notice" role="status">
            <Info size={16} className="login-notice-icon" />
            <span>
              Frontend UI only: Authentication backend is not connected yet. Use the Dashboard
              menu item to explore the patient monitoring UI.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default LoginModal;
