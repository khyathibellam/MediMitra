import React, { useState } from 'react';
import { Menu, X, LogIn, ShieldCheck } from 'lucide-react';
import './Navbar.css';

function Navbar({ activeView, onNavigate, onOpenLogin }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (target) => {
    setMobileMenuOpen(false);
    onNavigate(target);
  };

  const handleLoginClick = () => {
    setMobileMenuOpen(false);
    onOpenLogin();
  };

  return (
    <header className="navbar-wrapper">
      <div className="container navbar">
        {/* MediMitra Clinical Brand Logo */}
        <button
          type="button"
          className="navbar-logo"
          onClick={() => handleLinkClick('home')}
          aria-label="MediMitra Home"
        >
          <span className="logo-icon-box" aria-hidden="true">
            <svg
              width="22"
              height="22"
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
          <span className="logo-text-group">
            <span className="logo-name">
              Medi<span className="logo-accent">Mitra</span>
            </span>
            <span className="logo-tag">Clinical Health &amp; Risk Portal</span>
          </span>
        </button>

        {/* Desktop Navigation */}
        <nav className="navbar-links" aria-label="Primary Navigation">
          <button
            type="button"
            className={`nav-link ${activeView === 'home' ? 'active' : ''}`}
            onClick={() => handleLinkClick('home')}
          >
            Home
          </button>
          <button
            type="button"
            className={`nav-link ${activeView === 'dashboard' ? 'active' : ''}`}
            onClick={() => handleLinkClick('dashboard')}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={`nav-link ${activeView === 'about' ? 'active' : ''}`}
            onClick={() => handleLinkClick('about')}
          >
            About
          </button>

          <span className="nav-divider" aria-hidden="true" />

          <span className="nav-status-pill" title="Frontend Clinical UI">
            <ShieldCheck size={14} />
            <span>Care Portal</span>
          </span>

          <button
            type="button"
            className={`btn-login ${activeView === 'login' || activeView === 'register' ? 'active' : ''}`}
            onClick={handleLoginClick}
          >
            <LogIn size={16} />
            <span>Login</span>
          </button>
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-nav-drawer">
          <div className="container mobile-nav-inner">
            <button
              type="button"
              className={`mobile-nav-link ${activeView === 'home' ? 'active' : ''}`}
              onClick={() => handleLinkClick('home')}
            >
              Home
            </button>
            <button
              type="button"
              className={`mobile-nav-link ${activeView === 'dashboard' ? 'active' : ''}`}
              onClick={() => handleLinkClick('dashboard')}
            >
              Dashboard
            </button>
            <button
              type="button"
              className={`mobile-nav-link ${activeView === 'about' ? 'active' : ''}`}
              onClick={() => handleLinkClick('about')}
            >
              About
            </button>
            <button
              type="button"
              className="btn btn-primary mobile-login-btn"
              onClick={handleLoginClick}
            >
              <LogIn size={17} />
              <span>Login</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
