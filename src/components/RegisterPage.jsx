import React, { useState } from 'react';
import {
  User,
  Mail,
  Phone,
  Calendar,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { registerUser } from '../services/api';
import './AuthPages.css';

function RegisterPage({ onNavigateHome, onNavigateLogin }) {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    age: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (statusMessage) {
      setStatusMessage(null);
    }
  };

  const validate = () => {
    const nextErrors = {};
    const nameTrimmed = formData.fullName.trim();
    const emailTrimmed = formData.email.trim();
    const phoneDigits = formData.phone.replace(/[\s\-()]/g, '');
    const ageNum = Number(formData.age);

    if (!nameTrimmed) {
      nextErrors.fullName = 'Full name is required.';
    } else if (nameTrimmed.length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters.';
    }

    if (!emailTrimmed) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!formData.phone.trim()) {
      nextErrors.phone = 'Phone number is required.';
    } else if (!/^\+?\d{10,15}$/.test(phoneDigits)) {
      nextErrors.phone = 'Enter a valid phone number (10 to 15 digits).';
    }

    if (!formData.age) {
      nextErrors.age = 'Age is required.';
    } else if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) {
      nextErrors.age = 'Enter a valid age between 1 and 120.';
    }

    if (!formData.password) {
      nextErrors.password = 'Password is required.';
    } else if (formData.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }

    if (!formData.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.';
    } else if (formData.confirmPassword !== formData.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setStatusMessage(null);
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      await registerUser({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        age: Number(formData.age),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });

      setStatusMessage({
        type: 'success',
        text: `Account created for ${formData.fullName.trim()}. Redirecting to the login page...`,
      });

      setFormData({
        fullName: '',
        email: '',
        phone: '',
        age: '',
        password: '',
        confirmPassword: '',
      });

      setTimeout(() => {
        onNavigateLogin();
      }, 1200);
    } catch (err) {
      if (err.fieldErrors) {
        setErrors(err.fieldErrors);
      }
      setStatusMessage({
        type: 'error',
        text: err.message || 'Registration failed. Please check your details.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-page auth-page-register">
      <div className="container auth-container">
        <div className="auth-card auth-card-wide animate-fade-up">
          <button
            type="button"
            className="auth-back-link"
            onClick={onNavigateHome}
          >
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </button>

          {/* MediMitra Logo at the top */}
          <div className="auth-logo-wrap">
            <span className="auth-logo-icon" aria-hidden="true">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect x="10" y="3" width="4" height="18" rx="1.5" fill="#8ED8F0" opacity="0.32" />
                <rect x="3" y="10" width="18" height="4" rx="1.5" fill="#8ED8F0" opacity="0.32" />
                <path
                  d="M3.5 12H7.5L9.5 7.5L12.5 16.5L14.8 10.8L16.5 12H20.5"
                  stroke="#42D6D9"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="auth-logo-text">
              <span className="auth-brand">
                Medi<span>Mitra</span>
              </span>
              <span className="auth-brand-sub">Patient Health &amp; Risk Portal</span>
            </div>
          </div>

          <div className="auth-header">
            <h1 className="auth-title">Create your account</h1>
            <p className="auth-subtitle">
              Register to set up your patient profile for diabetes risk screening and monitoring.
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} autoComplete="off" noValidate>
            <div className="auth-form-grid">
              <div className="auth-field auth-field-full">
                <label htmlFor="reg-fullname">Full name</label>
                <div className={`auth-input-wrap ${errors.fullName ? 'has-error' : ''}`}>
                  <User size={17} className="auth-field-icon" aria-hidden="true" />
                  <input
                    id="reg-fullname"
                    type="text"
                    name="medimitra_reg_fullname"
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={(e) => handleChange('fullName', e.target.value)}
                    aria-invalid={Boolean(errors.fullName)}
                    autoComplete="off"
                  />
                </div>
                {errors.fullName && (
                  <span className="auth-error-msg" role="alert">
                    {errors.fullName}
                  </span>
                )}
              </div>

              <div className="auth-field auth-field-full">
                <label htmlFor="reg-email">Email address</label>
                <div className={`auth-input-wrap ${errors.email ? 'has-error' : ''}`}>
                  <Mail size={17} className="auth-field-icon" aria-hidden="true" />
                  <input
                    id="reg-email"
                    type="email"
                    name="medimitra_reg_email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    autoComplete="off"
                  />
                </div>
                {errors.email && (
                  <span className="auth-error-msg" role="alert">
                    {errors.email}
                  </span>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="reg-phone">Phone number</label>
                <div className={`auth-input-wrap ${errors.phone ? 'has-error' : ''}`}>
                  <Phone size={17} className="auth-field-icon" aria-hidden="true" />
                  <input
                    id="reg-phone"
                    type="tel"
                    name="medimitra_reg_phone"
                    placeholder="Enter your phone number"
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    aria-invalid={Boolean(errors.phone)}
                    autoComplete="off"
                  />
                </div>
                {errors.phone && (
                  <span className="auth-error-msg" role="alert">
                    {errors.phone}
                  </span>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="reg-age">Age</label>
                <div className={`auth-input-wrap ${errors.age ? 'has-error' : ''}`}>
                  <Calendar size={17} className="auth-field-icon" aria-hidden="true" />
                  <input
                    id="reg-age"
                    type="number"
                    name="medimitra_reg_age"
                    min="1"
                    max="120"
                    placeholder="Enter your age"
                    value={formData.age}
                    onChange={(e) => handleChange('age', e.target.value)}
                    aria-invalid={Boolean(errors.age)}
                    autoComplete="off"
                  />
                </div>
                {errors.age && (
                  <span className="auth-error-msg" role="alert">
                    {errors.age}
                  </span>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="reg-password">Password</label>
                <div className={`auth-input-wrap ${errors.password ? 'has-error' : ''}`}>
                  <Lock size={17} className="auth-field-icon" aria-hidden="true" />
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    name="medimitra_reg_password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    aria-invalid={Boolean(errors.password)}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {errors.password && (
                  <span className="auth-error-msg" role="alert">
                    {errors.password}
                  </span>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="reg-confirm-password">Confirm password</label>
                <div className={`auth-input-wrap ${errors.confirmPassword ? 'has-error' : ''}`}>
                  <Lock size={17} className="auth-field-icon" aria-hidden="true" />
                  <input
                    id="reg-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="medimitra_reg_confirm_password"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={(e) => handleChange('confirmPassword', e.target.value)}
                    aria-invalid={Boolean(errors.confirmPassword)}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <span className="auth-error-msg" role="alert">
                    {errors.confirmPassword}
                  </span>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="auth-white-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          {statusMessage && (
            <div className={`auth-status-banner ${statusMessage.type}`} role="status">
              {statusMessage.type === 'success' ? (
                <CheckCircle2 size={17} className="status-icon" />
              ) : (
                <AlertCircle size={17} className="status-icon" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="auth-switch-row">
            <span>Already have a MediMitra account?</span>
            <button
              type="button"
              className="auth-switch-link"
              onClick={onNavigateLogin}
            >
              Sign in to existing account
            </button>
          </div>

          <div className="auth-security-note">
            <ShieldCheck size={15} />
            <span>Secure registration powered by MediMitra Flask API.</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default RegisterPage;
