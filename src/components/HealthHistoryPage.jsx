import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  History,
  Activity,
  FileCheck2,
  Calendar,
  Search,
  PlusCircle,
  Eye,
  X,
  Cpu,
  Droplets,
  HeartPulse,
  Scale,
  Syringe,
  Ruler,
  Dna,
  ClipboardCheck,
  Trash2,
} from 'lucide-react';
import './HealthHistoryPage.css';

function HealthHistoryPage({
  assessments = [],
  isLoading = false,
  onNewAssessment,
  onDeleteAssessment,
  onViewAssessmentDetails,
  onViewExplanation,
  onBackToDashboard,
}) {
  const [dateSearch, setDateSearch] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [isLoadingExplanation, setIsLoadingExplanation] = useState(false);
  const [actionError, setActionError] = useState(null);

  const monthOptions = useMemo(() => {
    const map = new Map();
    assessments.forEach((item) => {
      if (item.monthKey && !map.has(item.monthKey)) {
        const label =
          item.monthLabel ||
          new Date(item.isoDate || item.date).toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric',
          });
        map.set(item.monthKey, label);
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [assessments]);

  const filteredAssessments = useMemo(() => {
    const query = dateSearch.trim().toLowerCase();

    return assessments.filter((item) => {
      const matchesMonth =
        selectedMonth === 'all' || item.monthKey === selectedMonth;
      if (!matchesMonth) return false;

      if (!query) return true;

      const dateText = String(item.date || '').toLowerCase();
      const isoText = String(item.isoDate || '').toLowerCase();
      return dateText.includes(query) || isoText.includes(query);
    });
  }, [assessments, dateSearch, selectedMonth]);

  const latestAssessment = assessments.length > 0 ? assessments[0] : null;

  const handleClearFilters = () => {
    setDateSearch('');
    setSelectedMonth('all');
  };

  const handleOpenDetails = async (row) => {
    setSelectedRecord(row);
    setActionError(null);
    if (onViewAssessmentDetails && row.numericId) {
      try {
        const fresh = await onViewAssessmentDetails(row.numericId);
        if (fresh) setSelectedRecord(fresh);
      } catch {
        // Keep current row details visible if refresh fails
      }
    }
  };

  const handleDelete = async (row) => {
    if (!onDeleteAssessment || !row.numericId) return;
    setDeletingId(row.numericId);
    setActionError(null);
    try {
      await onDeleteAssessment(row.numericId);
      if (selectedRecord?.numericId === row.numericId) {
        setSelectedRecord(null);
      }
    } catch (err) {
      setActionError(err.message || 'Failed to delete assessment.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="hh-page animate-fade-up">
      {/* 1. Page Header */}
      <div className="hh-header-card">
        <div className="hh-header-top">
          <button
            type="button"
            className="hh-back-btn"
            onClick={onBackToDashboard}
          >
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </button>

          <button
            type="button"
            className="hh-new-btn"
            onClick={onNewAssessment}
          >
            <PlusCircle size={17} />
            <span>New Assessment</span>
          </button>
        </div>

        <div className="hh-header-body">
          <div className="hh-header-icon" aria-hidden="true">
            <History size={26} />
          </div>
          <div>
            <h1 className="hh-title">My Health History</h1>
            <p className="hh-subtitle">
              Track and review your previous health assessments.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Health Summary Cards */}
      <section className="hh-summary-grid" aria-label="Health Summary">
        <div className="hh-summary-card">
          <div className="hh-card-icon" aria-hidden="true">
            <Activity size={22} />
          </div>
          <div className="hh-card-body">
            <span className="hh-card-label">Total Assessments</span>
            <strong className="hh-card-value tabular-nums">
              {assessments.length}
            </strong>
            <span className="hh-card-meta">
              {assessments.length === 1
                ? '1 saved record'
                : `${assessments.length} saved records`}
            </span>
          </div>
        </div>

        <div className="hh-summary-card">
          <div className="hh-card-icon" aria-hidden="true">
            <FileCheck2 size={22} />
          </div>
          <div className="hh-card-body">
            <span className="hh-card-label">Latest Assessment</span>
            <strong className="hh-card-value">
              {latestAssessment ? latestAssessment.id : 'None Yet'}
            </strong>
            <span className="hh-card-meta">
              {latestAssessment
                ? `Status: ${latestAssessment.resultStatus}`
                : 'No assessments submitted'}
            </span>
          </div>
        </div>

        <div className="hh-summary-card">
          <div className="hh-card-icon" aria-hidden="true">
            <Calendar size={22} />
          </div>
          <div className="hh-card-body">
            <span className="hh-card-label">Last Assessment Date</span>
            <strong className="hh-card-value">
              {latestAssessment ? latestAssessment.date : '—'}
            </strong>
            <span className="hh-card-meta">
              {latestAssessment
                ? 'Most recent submission'
                : 'Complete an assessment to begin'}
            </span>
          </div>
        </div>
      </section>

      {/* 3 & 5. Filter Toolbar + Assessment History Table */}
      <section className="hh-table-card" aria-label="Assessment History">
        <div className="hh-toolbar">
          <div>
            <h2 className="hh-section-title">Assessment Records</h2>
            <p className="hh-section-desc">
              Stored securely in your MediMitra patient record.
            </p>
          </div>

          <div className="hh-filters">
            <div className="hh-search-wrap">
              <Search size={16} className="hh-search-icon" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search by date (e.g. Dec 6)"
                value={dateSearch}
                onChange={(e) => setDateSearch(e.target.value)}
                aria-label="Search assessments by date"
              />
            </div>

            <select
              className="hh-month-select"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Filter assessments by month"
            >
              <option value="all">All Months</option>
              {monthOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="hh-toolbar-new-btn"
              onClick={onNewAssessment}
            >
              <PlusCircle size={16} />
              <span>New Assessment</span>
            </button>
          </div>
        </div>

        {actionError && (
          <div className="hh-error-banner" role="alert">
            <span>{actionError}</span>
          </div>
        )}

        {/* Empty State when no records exist at all */}
        {isLoading ? (
          <div className="hh-empty-state">
            <h3>Loading Health History...</h3>
            <p>Fetching your saved health assessment records from the database.</p>
          </div>
        ) : assessments.length === 0 ? (
          <div className="hh-empty-state">
            <div className="hh-empty-icon" aria-hidden="true">
              <ClipboardCheck size={30} />
            </div>
            <h3>No Health Assessments Yet</h3>
            <p>
              You have not submitted any diabetes risk assessments yet. Complete your first
              assessment to track your health records here.
            </p>
            <button
              type="button"
              className="hh-white-btn"
              onClick={onNewAssessment}
            >
              <PlusCircle size={17} />
              <span>New Assessment</span>
            </button>
          </div>
        ) : filteredAssessments.length === 0 ? (
          <div className="hh-empty-state">
            <div className="hh-empty-icon" aria-hidden="true">
              <Search size={28} />
            </div>
            <h3>No Matching Records Found</h3>
            <p>
              No assessments matched your current date search or month filter.
            </p>
            <button
              type="button"
              className="hh-white-btn"
              onClick={handleClearFilters}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="hh-table-responsive">
            <table className="hh-table">
              <thead>
                <tr>
                  <th>Assessment ID</th>
                  <th>Assessment Date</th>
                  <th>Glucose Level</th>
                  <th>Blood Pressure</th>
                  <th>BMI</th>
                  <th>Age</th>
                  <th>Result Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssessments.map((row) => (
                  <tr key={row.id}>
                    <td className="hh-id-cell">{row.id}</td>
                    <td>{row.date}</td>
                    <td className="tabular-nums">{row.glucose} mg/dL</td>
                    <td className="tabular-nums">{row.bloodPressure} mmHg</td>
                    <td className="tabular-nums">{row.bmi} kg/m²</td>
                    <td className="tabular-nums">{row.age} yrs</td>
                    <td>
                      <span className="hh-status-badge">
                        {row.resultStatus}
                        {row.riskProbability !== null &&
                        row.riskProbability !== undefined
                          ? ` (${(row.riskProbability * 100).toFixed(1)}%)`
                          : ''}
                      </span>
                    </td>
                    <td>
                      <div className="hh-action-group">
                        <button
                          type="button"
                          className="hh-view-btn"
                          onClick={() => handleOpenDetails(row)}
                        >
                          <Eye size={15} />
                          <span>View Details</span>
                        </button>
                        {onDeleteAssessment && (
                          <button
                            type="button"
                            className="hh-delete-btn"
                            onClick={() => handleDelete(row)}
                            disabled={deletingId === row.numericId}
                            aria-label={`Delete assessment ${row.id}`}
                          >
                            <Trash2 size={14} />
                            <span>
                              {deletingId === row.numericId ? 'Deleting...' : 'Delete'}
                            </span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 4. Assessment Details Modal */}
      {selectedRecord && (
        <div
          className="hh-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hh-detail-title"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="hh-modal-card animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hh-modal-head">
              <div>
                <span className="hh-modal-badge">{selectedRecord.id}</span>
                <h2 id="hh-detail-title">Assessment Details</h2>
                <p className="hh-modal-date">
                  Submitted on {selectedRecord.date}
                </p>
              </div>
              <button
                type="button"
                className="hh-modal-close"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close assessment details"
              >
                <X size={18} />
              </button>
            </div>

            <div className="hh-modal-status-box">
              <Cpu size={18} className="hh-modal-status-icon" />
              <div>
                <strong>
                  Prediction Status: {selectedRecord.resultStatus}
                  {selectedRecord.riskProbability !== null &&
                  selectedRecord.riskProbability !== undefined
                    ? ` (${(selectedRecord.riskProbability * 100).toFixed(1)}%)`
                    : ''}
                </strong>
                <span>
                  {selectedRecord.predictedClass !== null &&
                  selectedRecord.predictedClass !== undefined
                    ? 'Generated by the MediMitra Random Forest screening pipeline (educational use only).'
                    : 'Prediction has not been calculated for this record.'}
                </span>
              </div>
            </div>

            <div className="hh-detail-grid">
              <div className="hh-detail-item">
                <span className="hh-detail-label">
                  <Droplets size={14} /> Glucose Level
                </span>
                <strong>{selectedRecord.glucose} mg/dL</strong>
              </div>

              <div className="hh-detail-item">
                <span className="hh-detail-label">
                  <HeartPulse size={14} /> Blood Pressure
                </span>
                <strong>{selectedRecord.bloodPressure} mmHg</strong>
              </div>

              <div className="hh-detail-item">
                <span className="hh-detail-label">
                  <Scale size={14} /> BMI
                </span>
                <strong>{selectedRecord.bmi} kg/m²</strong>
              </div>

              <div className="hh-detail-item">
                <span className="hh-detail-label">
                  <Calendar size={14} /> Age
                </span>
                <strong>{selectedRecord.age} years</strong>
              </div>

              <div className="hh-detail-item">
                <span className="hh-detail-label">
                  <Syringe size={14} /> Insulin Level
                </span>
                <strong>{selectedRecord.insulin} µU/mL</strong>
              </div>

              <div className="hh-detail-item">
                <span className="hh-detail-label">
                  <Activity size={14} /> Pregnancies
                </span>
                <strong>{selectedRecord.pregnancies}</strong>
              </div>

              <div className="hh-detail-item">
                <span className="hh-detail-label">
                  <Ruler size={14} /> Skin Thickness
                </span>
                <strong>{selectedRecord.skinThickness} mm</strong>
              </div>

              <div className="hh-detail-item">
                <span className="hh-detail-label">
                  <Dna size={14} /> Pedigree Function
                </span>
                <strong>{selectedRecord.diabetesPedigreeFunction}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {onViewExplanation && (
                <button
                  type="button"
                  className="hh-white-btn hh-modal-close-action"
                  disabled={isLoadingExplanation}
                  onClick={async () => {
                    const rec = selectedRecord;
                    setIsLoadingExplanation(true);
                    try {
                      await onViewExplanation(rec);
                      setSelectedRecord(null);
                    } finally {
                      setIsLoadingExplanation(false);
                    }
                  }}
                >
                  {isLoadingExplanation ? 'Loading Explanation...' : 'View SHAP Explanation'}
                </button>
              )}
              <button
                type="button"
                className="hh-white-btn hh-modal-close-action"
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

export default HealthHistoryPage;
