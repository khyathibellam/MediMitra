import React, { useState, useEffect } from 'react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  Info,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { loginUser, setAuthToken } from '../services/api';
import './AuthPages.css';

function LoginPage({
  initialNotice = null,
  onNavigateHome,
  onNavigateRegister,
  onLoginSuccess,
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    initialNotice ? { type: 'info', text: initialNotice } : null
  );

  useEffect(() => {
    if (initialNotice) {
      setStatusMessage({ type: 'info', text: initialNotice });
    }
  }, [initialNotice]);

  const validate = () => {
    const nextErrors = {};
    const emailTrimmed = email.trim();

    if (!emailTrimmed) {
      nextErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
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
      const response = await loginUser({
        email: email.trim(),
        password,
        rememberMe,
      });

      setAuthToken(response.token, rememberMe);
      setStatusMessage({
        type: 'success',
        text: 'Login successful. Opening your patient dashboard...',
      });

      if (onLoginSuccess) {
        onLoginSuccess(response.user);
      }
    } catch (err) {
      if (err.fieldErrors) {
        setErrors(err.fieldErrors);
      }
      setStatusMessage({
        type: 'error',
        text: err.message || 'Unable to log in. Please check your credentials.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    setErrors({});
    setStatusMessage({
      type: 'info',
      text: 'Password recovery email reset is not configured in this local prototype.',
    });
  };

  return (
    <section className="auth-page">
      <div className="container auth-container">
        <div className="auth-card animate-fade-up">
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
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-subtitle">
              Sign in to review your health monitoring records and clinical dashboard.
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field">
              <label htmlFor="login-email">Email address</label>
              <div className={`auth-input-wrap ${errors.email ? 'has-error' : ''}`}>
                <Mail size={17} className="auth-field-icon" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  name="medimitra_login_email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                  }}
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
              <label htmlFor="login-password">Password</label>
              <div className={`auth-input-wrap ${errors.password ? 'has-error' : ''}`}>
                <Lock size={17} className="auth-field-icon" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  aria-invalid={Boolean(errors.password)}
                  autoComplete="current-password"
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

            <div className="auth-options-row">
              <label className="remember-checkbox">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="forgot-link"
                onClick={handleForgotPassword}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="auth-white-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Login'}
            </button>
          </form>

          {statusMessage && (
            <div className={`auth-status-banner ${statusMessage.type}`} role="status">
              {statusMessage.type === 'success' ? (
                <CheckCircle2 size={17} className="status-icon" />
              ) : statusMessage.type === 'error' ? (
                <AlertCircle size={17} className="status-icon" />
              ) : (
                <Info size={17} className="status-icon" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="auth-switch-row">
            <span>New to MediMitra?</span>
            <button
              type="button"
              className="auth-switch-link"
              onClick={onNavigateRegister}
            >
              Create a new account
            </button>
          </div>

          <div className="auth-security-note">
            <ShieldCheck size={15} />
            <span>Protected patient portal authentication.</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default LoginPage;
