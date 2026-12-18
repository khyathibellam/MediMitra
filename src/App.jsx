import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Features from './components/Features';
import About from './components/About';
import Dashboard from './components/Dashboard';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import Footer from './components/Footer';
import {
  getAuthToken,
  clearAuthToken,
  fetchProfile,
} from './services/api';
import './App.css';

function App() {
  const [activeView, setActiveView] = useState('home');
  const [currentUser, setCurrentUser] = useState(null);
  const [loginNotice, setLoginNotice] = useState(null);

  // Restore authenticated session if a valid token is stored
  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;

    let cancelled = false;
    fetchProfile()
      .then((res) => {
        if (!cancelled && res?.user) {
          setCurrentUser(res.user);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearAuthToken();
          setCurrentUser(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleNavigate = (target) => {
    if (target === 'dashboard') {
      if (!currentUser && !getAuthToken()) {
        setLoginNotice('Please sign in to access your Patient Dashboard.');
        setActiveView('login');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setLoginNotice(null);
      setActiveView('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target === 'login' || target === 'register') {
      setLoginNotice(null);
      setActiveView(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target === 'about') {
      setLoginNotice(null);
      setActiveView('about');
      setTimeout(() => {
        const aboutEl = document.getElementById('about');
        if (aboutEl) {
          aboutEl.scrollIntoView({ behavior: 'smooth' });
        }
      }, 40);
      return;
    }

    setLoginNotice(null);
    setActiveView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExploreFeatures = () => {
    if (activeView !== 'home' && activeView !== 'about') {
      setActiveView('home');
      setTimeout(() => {
        document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
      return;
    }
    document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setLoginNotice(null);
    setActiveView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = (notice = null) => {
    clearAuthToken();
    setCurrentUser(null);
    setLoginNotice(notice);
    setActiveView('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (activeView === 'dashboard') {
    return (
      <Dashboard
        currentUser={currentUser}
        onUserLoaded={(user) => setCurrentUser(user)}
        onBackHome={() => handleNavigate('home')}
        onLogout={handleLogout}
      />
    );
  }

  const renderPageContent = () => {
    if (activeView === 'login') {
      return (
        <LoginPage
          initialNotice={loginNotice}
          onNavigateHome={() => handleNavigate('home')}
          onNavigateRegister={() => handleNavigate('register')}
          onLoginSuccess={handleLoginSuccess}
        />
      );
    }

    if (activeView === 'register') {
      return (
        <RegisterPage
          onNavigateHome={() => handleNavigate('home')}
          onNavigateLogin={() => handleNavigate('login')}
        />
      );
    }

    return (
      <>
        <Hero
          onGetStarted={() => handleNavigate('dashboard')}
          onLearnMore={handleExploreFeatures}
        />
        <Features onOpenDashboard={() => handleNavigate('dashboard')} />
        <About onGetStarted={() => handleNavigate('dashboard')} />
      </>
    );
  };

  return (
    <div className="app-shell">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenLogin={() => handleNavigate('login')}
      />

      <main className="main-content">{renderPageContent()}</main>

      <Footer
        onNavigate={handleNavigate}
        onOpenLogin={() => handleNavigate('login')}
      />
    </div>
  );
}

export default App;
