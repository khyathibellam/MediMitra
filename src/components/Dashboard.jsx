import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  ClipboardCheck,
  History,
  User,
  Settings,
  LogOut,
  Bell,
  Menu,
  X,
  HeartPulse,
  Activity,
  FileCheck2,
  ArrowRight,
  Eye,
  Info,
  ShieldCheck,
  Home,
} from 'lucide-react';
import RiskAssessmentPage from './RiskAssessmentPage';
import RiskAssessmentResultsPage from './RiskAssessmentResultsPage';
import HealthHistoryPage from './HealthHistoryPage';
import {
  fetchProfile,
  fetchAssessments,
  predictDiabetesRisk,
  explainDiabetesRisk,
  explainSavedAssessment,
  createAssessment,
  fetchAssessmentById,
  deleteAssessment,
} from '../services/api';
import './Dashboard.css';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'assessment', label: 'Risk Assessment', icon: ClipboardCheck },
  { id: 'history', label: 'Health History', icon: History },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function getInitials(name) {
  if (!name) return 'MM';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function Dashboard({ currentUser, onUserLoaded, onBackHome, onLogout }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const [patientProfile, setPatientProfile] = useState(currentUser || null);
  const [assessments, setAssessments] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState(null);

  // Stored assessment form draft, latest submitted payload, ML prediction & SHAP explanation
  const [assessmentDraft, setAssessmentDraft] = useState(null);
  const [latestAssessmentPayload, setLatestAssessmentPayload] = useState(null);
  const [latestPredictionResult, setLatestPredictionResult] = useState(null);
  const [latestShapExplanation, setLatestShapExplanation] = useState(null);
  const [latestShapError, setLatestShapError] = useState(null);
  const [assessmentSaveWarning, setAssessmentSaveWarning] = useState(null);
  const [assessmentDate, setAssessmentDate] = useState('');
  const [assessmentFormKey, setAssessmentFormKey] = useState(0);
  const [isLoadingSavedExplanation, setIsLoadingSavedExplanation] = useState(false);

  // Local UI preferences state for Settings view
  const [settingsState, setSettingsState] = useState({
    emailReminders: true,
    glucoseUnit: 'mg/dL',
    weeklySummary: true,
  });
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Fetch authenticated patient profile & assessment history from Flask API
  useEffect(() => {
    let cancelled = false;

    async function loadDashboardData() {
      setIsLoadingData(true);
      setDataError(null);
      try {
        const [profileRes, assessmentsRes] = await Promise.all([
          fetchProfile(),
          fetchAssessments(),
        ]);

        if (cancelled) return;

        if (profileRes?.user) {
          setPatientProfile(profileRes.user);
          if (onUserLoaded) {
            onUserLoaded(profileRes.user);
          }
        }
        if (Array.isArray(assessmentsRes?.assessments)) {
          setAssessments(assessmentsRes.assessments);
        }
      } catch (err) {
        if (cancelled) return;
        if (err.status === 401) {
          onLogout('Your session expired. Please sign in again.');
          return;
        }
        setDataError(err.message || 'Failed to load your patient records.');
      } finally {
        if (!cancelled) {
          setIsLoadingData(false);
        }
      }
    }

    loadDashboardData();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setSidebarOpen(false);
    setNotificationsOpen(false);
    setSettingsSaved(false);
  };

  const handleStartNewAssessment = () => {
    setAssessmentDraft(null);
    setAssessmentFormKey((k) => k + 1);
    handleSelectTab('assessment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveAssessmentDraft = (draftValues, validatedPayload) => {
    setAssessmentDraft(draftValues);
    if (validatedPayload !== undefined) {
      setLatestAssessmentPayload(validatedPayload);
    }
  };

  const handleAssessmentSubmitted = async (pascalPayload) => {
    const predictionRes = await predictDiabetesRisk(pascalPayload);

    let explanationData = null;
    let explanationErrMsg = null;
    try {
      const explainRes = await explainDiabetesRisk(pascalPayload);
      explanationData = explainRes?.explanation || null;
    } catch (err) {
      explanationErrMsg =
        err.message || 'Feature explanation could not be generated for this assessment.';
    }

    let savedRecord = null;
    let warningMsg = null;

    try {
      const saveRes = await createAssessment(pascalPayload);
      savedRecord = saveRes?.assessment || null;
      if (savedRecord) {
        setAssessments((prev) => [savedRecord, ...prev]);
      }
    } catch (err) {
      if (err.status === 401) {
        onLogout('Your session expired. Please sign in again.');
        return;
      }
      warningMsg =
        'Prediction succeeded, but saving to your patient history failed. Please check your connection.';
    }

    const fallbackToday = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    setLatestPredictionResult(predictionRes);
    setLatestShapExplanation(explanationData);
    setLatestShapError(explanationErrMsg);
    setLatestAssessmentPayload(savedRecord || pascalPayload);
    setAssessmentDate(savedRecord?.date || fallbackToday);
    setAssessmentSaveWarning(warningMsg);
    setAssessmentDraft(null);
    setAssessmentFormKey((k) => k + 1);
    setActiveTab('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSavedAssessmentExplanation = async (record) => {
    if (isLoadingSavedExplanation) return;
    setIsLoadingSavedExplanation(true);
    setSelectedRecord(null);
    setAssessmentSaveWarning(null);
    setLatestAssessmentPayload(record);
    setAssessmentDate(record.date);

    const hasSavedPrediction =
      record.predictedClass !== null && record.predictedClass !== undefined;

    setLatestPredictionResult(
      hasSavedPrediction
        ? {
            predictedClass: record.predictedClass,
            predictedLabel: record.resultStatus,
            probability: record.riskProbability,
            modelName: 'Random Forest',
            disclaimer:
              'MediMitra is an educational risk-screening prototype, not a medical diagnosis tool.',
          }
        : null
    );

    try {
      const res = await explainSavedAssessment(record.numericId);
      setLatestShapExplanation(res?.explanation || null);
      setLatestShapError(null);
    } catch (err) {
      setLatestShapExplanation(null);
      setLatestShapError(
        err.message || 'Unable to load SHAP explanation for this assessment.'
      );
    } finally {
      setIsLoadingSavedExplanation(false);
    }

    setActiveTab('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewAssessmentDetails = async (numericId) => {
    const res = await fetchAssessmentById(numericId);
    return res?.assessment || null;
  };

  const handleOpenDashboardRecordDetails = async (row) => {
    setSelectedRecord(row);
    if (row.numericId) {
      try {
        const fresh = await handleViewAssessmentDetails(row.numericId);
        if (fresh) setSelectedRecord(fresh);
      } catch {
        // Keep visible row data if detail refresh fails
      }
    }
  };

  const handleDeleteAssessment = async (numericId) => {
    await deleteAssessment(numericId);
    setAssessments((prev) => prev.filter((item) => item.numericId !== numericId));
    if (selectedRecord?.numericId === numericId) {
      setSelectedRecord(null);
    }
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setSettingsSaved(true);
  };

  const latestAssessment = assessments.length > 0 ? assessments[0] : null;
  const displayName = patientProfile?.fullName || 'Patient';
  const initials = getInitials(displayName);

  const notificationsList = [
    {
      id: 1,
      title:
        assessments.length > 0
          ? `Latest record ${assessments[0].id} saved (${assessments[0].date})`
          : 'Complete your first diabetes risk assessment',
      time: assessments.length > 0 ? assessments[0].resultStatus : 'Patient Reminder',
    },
    {
      id: 2,
      title: 'ML prediction engine will connect in the next phase',
      time: 'System Status',
    },
  ];

  const pageTitles = {
    overview: 'Patient Dashboard',
    assessment: 'Diabetes Risk Assessment',
    results: 'Assessment Results',
    history: 'Health History',
    profile: 'My Profile',
    settings: 'Settings',
  };

  return (
    <div className="pd-shell">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="pd-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside className={`pd-sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Patient Sidebar">
        <div className="pd-sidebar-top">
          <button
            type="button"
            className="pd-logo-btn"
            onClick={onBackHome}
            aria-label="MediMitra Home"
          >
            <span className="pd-logo-icon" aria-hidden="true">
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
            <span className="pd-logo-text">
              <span className="pd-logo-name">
                Medi<span>Mitra</span>
              </span>
              <span className="pd-logo-sub">Patient Care Portal</span>
            </span>
          </button>

          <button
            type="button"
            className="pd-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="pd-sidebar-nav">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isItemActive =
              activeTab === item.id ||
              (item.id === 'assessment' && activeTab === 'results');
            return (
              <button
                key={item.id}
                type="button"
                className={`pd-nav-item ${isItemActive ? 'active' : ''}`}
                onClick={() => handleSelectTab(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pd-sidebar-footer">
          <button type="button" className="pd-nav-item" onClick={onBackHome}>
            <Home size={18} />
            <span>Back to Home</span>
          </button>
          <button
            type="button"
            className="pd-nav-item pd-logout-btn"
            onClick={() => onLogout(null)}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="pd-main-wrapper">
        {/* Top Navigation Bar */}
        <header className="pd-topbar">
          <div className="pd-topbar-left">
            <button
              type="button"
              className="pd-mobile-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={21} />
            </button>
            <div>
              <span className="pd-topbar-title">{pageTitles[activeTab]}</span>
              <span className="pd-topbar-badge">
                {patientProfile?.patientCode || 'MediMitra Portal'}
              </span>
            </div>
          </div>

          <div className="pd-topbar-right">
            {/* Notification Bell */}
            <div className="pd-notif-wrap">
              <button
                type="button"
                className="pd-icon-btn"
                onClick={() => setNotificationsOpen((prev) => !prev)}
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
              >
                <Bell size={19} />
                <span className="pd-notif-dot" aria-hidden="true" />
              </button>

              {notificationsOpen && (
                <div className="pd-notif-dropdown" role="region" aria-label="Notifications list">
                  <div className="pd-notif-header">
                    <strong>Notifications</strong>
                    <span>Portal</span>
                  </div>
                  <ul>
                    {notificationsList.map((item) => (
                      <li key={item.id}>
                        <p>{item.title}</p>
                        <span>{item.time}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Patient Profile Chip */}
            <button
              type="button"
              className="pd-profile-chip"
              onClick={() => handleSelectTab('profile')}
            >
              <span className="pd-avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="pd-profile-info">
                <strong>{displayName}</strong>
                <span>{patientProfile?.patientCode || 'Patient'}</span>
              </span>
            </button>
          </div>
        </header>

        {/* Active Dashboard View */}
        <main className="pd-content">
          {dataError && (
            <div className="pd-notice" role="alert" style={{ marginBottom: '18px' }}>
              <Info size={18} className="pd-notice-icon" />
              <div>
                <strong>Connection Notice</strong>
                <p>{dataError}</p>
              </div>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="pd-stack animate-fade-up">
              {/* Welcome Section */}
              <section className="pd-welcome-card">
                <div>
                  <h1 className="pd-welcome-title">
                    Welcome back, {displayName}!
                  </h1>
                  <p className="pd-welcome-subtitle">
                    Take a step towards better health today.
                  </p>
                </div>
                <span className="pd-sample-pill">
                  <ShieldCheck size={15} />
                  <span>Authenticated Patient Portal</span>
                </span>
              </section>

              {/* Health Overview (3 White Information Cards) */}
              <section className="pd-overview-grid" aria-label="Health Overview">
                <div className="pd-info-card">
                  <div className="pd-card-icon" aria-hidden="true">
                    <FileCheck2 size={22} />
                  </div>
                  <div className="pd-card-body">
                    <span className="pd-card-label">Last Risk Assessment</span>
                    <strong className="pd-card-value">
                      {latestAssessment ? latestAssessment.resultStatus : 'No Assessments Yet'}
                    </strong>
                    <span className="pd-card-meta">
                      {latestAssessment
                        ? `Recorded on ${latestAssessment.date}`
                        : 'Submit your first assessment'}
                    </span>
                  </div>
                </div>

                <div className="pd-info-card">
                  <div className="pd-card-icon" aria-hidden="true">
                    <Activity size={22} />
                  </div>
                  <div className="pd-card-body">
                    <span className="pd-card-label">Total Assessments</span>
                    <strong className="pd-card-value tabular-nums">
                      {isLoadingData
                        ? '...'
                        : `${assessments.length} ${
                            assessments.length === 1 ? 'Assessment' : 'Assessments'
                          }`}
                    </strong>
                    <span className="pd-card-meta">Saved in MediMitra database</span>
                  </div>
                </div>

                <div className="pd-info-card">
                  <div className="pd-card-icon" aria-hidden="true">
                    <HeartPulse size={22} />
                  </div>
                  <div className="pd-card-body">
                    <span className="pd-card-label">Health Monitoring Status</span>
                    <strong className="pd-card-value">
                      {assessments.length > 0 ? 'Active Tracking' : 'Ready to Start'}
                    </strong>
                    <span className="pd-card-meta">
                      {assessments.length > 0
                        ? 'Health history up to date'
                        : 'Start an assessment below'}
                    </span>
                  </div>
                </div>
              </section>

              {/* Diabetes Risk Assessment Highlighted Card */}
              <section className="pd-highlight-card">
                <div className="pd-highlight-content">
                  <span className="pd-highlight-tag">Preventive Health Screening</span>
                  <h2 className="pd-highlight-title">Check Your Diabetes Risk</h2>
                  <p className="pd-highlight-desc">
                    Complete a simple health assessment to understand your diabetes risk.
                  </p>
                </div>
                <button
                  type="button"
                  className="pd-white-btn"
                  onClick={handleStartNewAssessment}
                >
                  <span>Start Assessment</span>
                  <ArrowRight size={17} />
                </button>
              </section>

              {/* Recent Assessment History Table */}
              <section className="pd-table-card">
                <div className="pd-table-header">
                  <div>
                    <h2 className="pd-section-heading">Recent Assessment History</h2>
                    <p className="pd-section-sub">
                      Your submitted assessments retrieved from the MediMitra database.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="pd-table-action-btn"
                    onClick={() => handleSelectTab('history')}
                  >
                    <span>View All History</span>
                  </button>
                </div>

                {isLoadingData ? (
                  <div className="pd-empty-recent">
                    <p>Loading your health assessment history...</p>
                  </div>
                ) : assessments.length === 0 ? (
                  <div className="pd-empty-recent">
                    <p>No assessment records saved yet. Click Start Assessment above to begin.</p>
                  </div>
                ) : (
                  <div className="pd-table-responsive">
                    <table className="pd-table">
                      <thead>
                        <tr>
                          <th>Assessment Date</th>
                          <th>Glucose Level</th>
                          <th>BMI</th>
                          <th>Result Status</th>
                          <th>View Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assessments.slice(0, 5).map((row) => (
                          <tr key={row.id}>
                            <td>{row.date}</td>
                            <td className="tabular-nums">{row.glucose} mg/dL</td>
                            <td className="tabular-nums">{row.bmi} kg/m²</td>
                            <td>
                              <span
                                className={`pd-risk-badge ${
                                  row.predictedClass === 1 ? 'moderate' : 'low'
                                }`}
                              >
                                {row.resultStatus}
                                {row.riskProbability !== null &&
                                row.riskProbability !== undefined
                                  ? ` (${(row.riskProbability * 100).toFixed(1)}%)`
                                  : ''}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="pd-table-action-btn"
                                onClick={() => handleOpenDashboardRecordDetails(row)}
                              >
                                <Eye size={15} />
                                <span>View Details</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* Diabetes Risk Assessment Page */}
          {activeTab === 'assessment' && (
            <RiskAssessmentPage
              key={assessmentFormKey}
              initialValues={assessmentDraft}
              savedPayload={null}
              onBackToDashboard={() => handleSelectTab('overview')}
              onSaveDraft={handleSaveAssessmentDraft}
              onSubmitSuccess={handleAssessmentSubmitted}
            />
          )}

          {/* Diabetes Risk Prediction Results Page */}
          {activeTab === 'results' && (
            <RiskAssessmentResultsPage
              submittedData={latestAssessmentPayload}
              predictionResult={latestPredictionResult}
              explanationData={latestShapExplanation}
              explanationError={latestShapError}
              assessmentDate={assessmentDate}
              saveWarning={assessmentSaveWarning}
              onViewHistory={() => handleSelectTab('history')}
              onRetakeAssessment={handleStartNewAssessment}
              onBackToDashboard={() => handleSelectTab('overview')}
            />
          )}

          {/* Health History Page */}
          {activeTab === 'history' && (
            <HealthHistoryPage
              assessments={assessments}
              isLoading={isLoadingData}
              onNewAssessment={handleStartNewAssessment}
              onViewAssessmentDetails={handleViewAssessmentDetails}
              onViewExplanation={handleOpenSavedAssessmentExplanation}
              onDeleteAssessment={handleDeleteAssessment}
              onBackToDashboard={() => handleSelectTab('overview')}
            />
          )}

          {/* My Profile View */}
          {activeTab === 'profile' && (
            <div className="pd-stack animate-fade-up">
              <div className="pd-panel-card">
                <div className="pd-panel-head">
                  <div className="pd-card-icon" aria-hidden="true">
                    <User size={22} />
                  </div>
                  <div>
                    <h1 className="pd-panel-title">My Patient Profile</h1>
                    <p className="pd-panel-subtitle">
                      Your registered MediMitra patient account details.
                    </p>
                  </div>
                </div>

                <div className="pd-profile-grid">
                  <div className="pd-profile-item">
                    <span>Full Name</span>
                    <strong>{patientProfile?.fullName || '—'}</strong>
                  </div>
                  <div className="pd-profile-item">
                    <span>Patient ID</span>
                    <strong>{patientProfile?.patientCode || '—'}</strong>
                  </div>
                  <div className="pd-profile-item">
                    <span>Email Address</span>
                    <strong>{patientProfile?.email || '—'}</strong>
                  </div>
                  <div className="pd-profile-item">
                    <span>Phone Number</span>
                    <strong>{patientProfile?.phone || '—'}</strong>
                  </div>
                  <div className="pd-profile-item">
                    <span>Age</span>
                    <strong>
                      {patientProfile?.age ? `${patientProfile.age} years` : '—'}
                    </strong>
                  </div>
                  <div className="pd-profile-item">
                    <span>Total Assessments</span>
                    <strong>{assessments.length}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Settings View */}
          {activeTab === 'settings' && (
            <div className="pd-stack animate-fade-up">
              <div className="pd-panel-card">
                <div className="pd-panel-head">
                  <div className="pd-card-icon" aria-hidden="true">
                    <Settings size={22} />
                  </div>
                  <div>
                    <h1 className="pd-panel-title">Portal Settings</h1>
                    <p className="pd-panel-subtitle">
                      Manage local UI display and reminder preferences.
                    </p>
                  </div>
                </div>

                <form className="pd-settings-form" onSubmit={handleSaveSettings}>
                  <label className="pd-toggle-row">
                    <div>
                      <strong>Assessment Reminders</strong>
                      <span>Show reminder alerts for scheduled health checks</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={settingsState.emailReminders}
                      onChange={(e) =>
                        setSettingsState((p) => ({ ...p, emailReminders: e.target.checked }))
                      }
                    />
                  </label>

                  <label className="pd-toggle-row">
                    <div>
                      <strong>Weekly Health Summary</strong>
                      <span>Highlight weekly wellness activity on dashboard</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={settingsState.weeklySummary}
                      onChange={(e) =>
                        setSettingsState((p) => ({ ...p, weeklySummary: e.target.checked }))
                      }
                    />
                  </label>

                  <label className="pd-field">
                    <span>Preferred Glucose Unit</span>
                    <select
                      value={settingsState.glucoseUnit}
                      onChange={(e) =>
                        setSettingsState((p) => ({ ...p, glucoseUnit: e.target.value }))
                      }
                    >
                      <option value="mg/dL">mg/dL</option>
                      <option value="mmol/L">mmol/L</option>
                    </select>
                  </label>

                  <button type="submit" className="pd-white-btn">
                    Save Preferences
                  </button>
                </form>

                {settingsSaved && (
                  <div className="pd-notice" role="status">
                    <Info size={18} className="pd-notice-icon" />
                    <span>
                      Display preferences updated for your current session.
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* View Details Modal */}
      {selectedRecord && (
        <div
          className="pd-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="record-detail-title"
          onClick={() => setSelectedRecord(null)}
        >
          <div className="pd-modal-card animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="pd-modal-head">
              <div>
                <span className="pd-sample-badge">{selectedRecord.id}</span>
                <h2 id="record-detail-title">Assessment Details</h2>
              </div>
              <button
                type="button"
                className="pd-modal-close"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close details"
              >
                <X size={18} />
              </button>
            </div>

            <div className="pd-detail-list">
              <div>
                <span>Assessment Date</span>
                <strong>{selectedRecord.date}</strong>
              </div>
              <div>
                <span>Glucose Level</span>
                <strong>{selectedRecord.glucose} mg/dL</strong>
              </div>
              <div>
                <span>Blood Pressure</span>
                <strong>{selectedRecord.bloodPressure} mmHg</strong>
              </div>
              <div>
                <span>BMI</span>
                <strong>{selectedRecord.bmi} kg/m²</strong>
              </div>
              <div>
                <span>Age</span>
                <strong>{selectedRecord.age} years</strong>
              </div>
              <div>
                <span>Prediction Status</span>
                <strong>{selectedRecord.resultStatus}</strong>
              </div>
              {selectedRecord.riskProbability !== null &&
                selectedRecord.riskProbability !== undefined && (
                  <div>
                    <span>Risk Probability</span>
                    <strong>
                      {(selectedRecord.riskProbability * 100).toFixed(1)}%
                    </strong>
                  </div>
                )}
            </div>

            <p className="pd-detail-note">
              {selectedRecord.predictedClass !== null &&
              selectedRecord.predictedClass !== undefined
                ? 'Prediction generated by the MediMitra ML screening pipeline for educational monitoring only.'
                : 'Prediction has not been calculated for this record.'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                className="pd-white-btn pd-modal-btn"
                disabled={isLoadingSavedExplanation}
                onClick={() => handleOpenSavedAssessmentExplanation(selectedRecord)}
              >
                {isLoadingSavedExplanation ? 'Loading Explanation...' : 'View SHAP Explanation'}
              </button>
              <button
                type="button"
                className="pd-white-btn pd-modal-btn"
                onClick={() => setSelectedRecord(null)}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
