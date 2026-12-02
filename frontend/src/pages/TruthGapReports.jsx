// TruthGapReports.jsx – Executive Truth Gap Reports Page
import { useState, useEffect } from 'react'
import {
  FileSpreadsheet,
  AlertTriangle,
  Mail,
  CheckCircle,
  Building2,
  Calendar,
  Layers,
  ArrowRight,
  Trash2,
  TrendingDown,
  Sparkles,
  ShieldAlert,
} from 'lucide-react'
import { api } from '../api'

export function TruthGapReports({
  selectedReportId,
  onNavigate,
  onTriggerEmailGeneration,
}) {
  const [reports, setReports] = useState([])
  const [activeReportId, setActiveReportId] = useState(selectedReportId || null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [generatingEmails, setGeneratingEmails] = useState(false)
  const [actionSuccess, setActionSuccess] = useState(null)

  useEffect(() => {
    loadReports()
  }, [])

  useEffect(() => {
    if (selectedReportId) setActiveReportId(selectedReportId)
  }, [selectedReportId])

  async function loadReports() {
    setLoading(true)
    try {
      const data = await api.reports.list()
      const list = data.reports || []
      setReports(list)
      if (list.length > 0 && !activeReportId) {
        setActiveReportId(list[0].id)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const activeReport = reports.find((r) => r.id === activeReportId)
  const analysis = activeReport?.analysis_data || {}

  async function handleGenerateEmails(reportId) {
    setGeneratingEmails(true)
    setError(null)
    try {
      const res = await api.reports.generateEmails(reportId)
      if (onTriggerEmailGeneration) {
        onTriggerEmailGeneration(reportId)
      }
      setActionSuccess(`Generated ${res.count} department action emails. Redirecting to Email Hub...`)
      setTimeout(() => {
        onNavigate('ai-action-emails')
      }, 1000)
    } catch (err) {
      setError(`Failed to generate action emails: ${err.message}`)
    } finally {
      setGeneratingEmails(false)
    }
  }

  async function handleDeleteReport(reportId, brandName) {
    if (!confirm(`Delete report for "${brandName}"? This will also remove any associated generated emails.`)) return
    try {
      await api.reports.delete(reportId)
      const updated = reports.filter((r) => r.id !== reportId)
      setReports(updated)
      if (updated.length > 0) setActiveReportId(updated[0].id)
      else setActiveReportId(null)
    } catch (err) {
      setError(err.message)
    }
  }

  const severityBadgeClass = {
    Critical: 'severity-critical',
    High: 'severity-high',
    Medium: 'severity-medium',
    Low: 'severity-low',
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div className="page-title">Truth Gap Audit Reports</div>
            <div className="page-subtitle">
              Detailed findings comparing brand promises against actual consumer experiences.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {activeReport && (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => handleGenerateEmails(activeReport.id)}
                disabled={generatingEmails}
              >
                {generatingEmails ? (
                  <><span className="spinner" /> Generating Emails...</>
                ) : (
                  <><Mail size={14} /> Generate Action Emails</>
                )}
              </button>
            )}
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('consumer-feedback')}>
              New Analysis
            </button>
          </div>
        </div>
      </div>

      <div className="page-body">
        {error && <div className="error-box">{error}</div>}
        {actionSuccess && (
          <div className="notice notice-success" style={{ marginBottom: 18 }}>
            <CheckCircle size={15} style={{ flexShrink: 0 }} />
            <span>{actionSuccess}</span>
          </div>
        )}

        {loading ? (
          <div className="loading-row"><span className="spinner" /> Loading reports...</div>
        ) : reports.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <FileSpreadsheet size={40} />
              <h3>No Truth Gap Reports available</h3>
              <p>Submit consumer feedback on the Consumer Feedback page to generate your first audit report.</p>
              <button
                className="btn btn-primary btn-sm"
                style={{ marginTop: 16 }}
                onClick={() => onNavigate('consumer-feedback')}
              >
                Go to Consumer Feedback
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2.6fr', gap: 24 }}>
            {/* Left: Report History Selector */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Audit Reports ({reports.length})</div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {reports.map((r) => {
                  const isSelected = r.id === activeReportId
                  return (
                    <div
                      key={r.id}
                      style={{
                        padding: '14px',
                        borderRadius: 'var(--radius-md)',
                        border: `1.5px solid ${isSelected ? 'var(--emerald-green)' : 'var(--cool-gray)'}`,
                        backgroundColor: isSelected ? 'var(--emerald-light)' : 'var(--white)',
                        cursor: 'pointer',
                        transition: 'all 150ms ease',
                      }}
                      onClick={() => setActiveReportId(r.id)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, color: isSelected ? 'var(--emerald-hover)' : 'var(--text-main)' }}>
                          {r.brand_name}
                        </div>
                        <span className={`badge ${severityBadgeClass[r.severity] || 'badge-gray'}`} style={{ fontSize: 10.5 }}>
                          {r.severity}
                        </span>
                      </div>

                      <div style={{ fontSize: 12, color: 'var(--muted-slate)', marginTop: 4, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        "{r.brand_promise}"
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 6, borderTop: '1px solid rgba(0,0,0,0.06)' }}>
                        <span style={{ fontSize: 11, color: '#94A3B8' }}>
                          {new Date(r.created_at).toLocaleDateString()}
                        </span>
                        <button
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '2px 6px', color: 'var(--danger-color)' }}
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteReport(r.id, r.brand_name)
                          }}
                          title="Delete Report"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Right: Detailed Active Report View */}
            {activeReport && (
              <div className="card">
                {/* Header Section */}
                <div className="report-header">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span className="report-brand-name">{activeReport.brand_name}</span>
                      <span className={`badge ${severityBadgeClass[activeReport.severity] || 'badge-gray'}`}>
                        {activeReport.severity} Severity
                      </span>
                      {analysis.ai_powered && (
                        <span className="badge badge-blue">
                          <Sparkles size={11} /> {analysis.ai_model || 'Gemini AI'}
                        </span>
                      )}
                    </div>
                    <div className="report-promise">
                      Official Promise: "{activeReport.brand_promise}"
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, color: 'var(--muted-slate)' }}>Analysis Date</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main)' }}>
                      {new Date(activeReport.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                {/* Summary Card */}
                <div style={{ padding: '16px 18px', background: 'var(--soft-white)', borderRadius: 'var(--radius-md)', border: '1px solid var(--cool-gray)', marginBottom: 20 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted-slate)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
                    Overall Truth Gap Summary
                  </div>
                  <div style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--text-main)', lineHeight: 1.5 }}>
                    {activeReport.overall_summary}
                  </div>
                  {activeReport.potential_impact && (
                    <div style={{ fontSize: 12.5, color: '#B45309', marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                      <span><strong>Business Impact:</strong> {activeReport.potential_impact}</span>
                    </div>
                  )}
                </div>

                {/* Evidence Metrics */}
                <div className="grid-3" style={{ marginBottom: 20 }}>
                  <div className="stat-card" style={{ padding: 14 }}>
                    <div className="stat-card-label">Reviews Analyzed</div>
                    <div className="stat-card-value" style={{ fontSize: 22 }}>
                      {analysis.review_counts?.total ?? '—'}
                    </div>
                    <div className="stat-card-sub">Consumer feedback records</div>
                  </div>

                  <div className="stat-card" style={{ padding: 14 }}>
                    <div className="stat-card-label">Negative Mentions</div>
                    <div className="stat-card-value" style={{ fontSize: 22, color: 'var(--warning-color)' }}>
                      {analysis.review_counts?.negative ?? 0}
                    </div>
                    <div className="stat-card-sub">
                      {analysis.review_counts?.negative_rate_pct ?? 0}% mention rate
                    </div>
                  </div>

                  <div className="stat-card" style={{ padding: 14 }}>
                    <div className="stat-card-label">Primary Theme</div>
                    <div className="stat-card-value" style={{ fontSize: 20, color: 'var(--text-main)', textTransform: 'capitalize' }}>
                      {analysis.primary_theme || 'General'}
                    </div>
                    <div className="stat-card-sub">{analysis.confidence?.level || 'Medium'} Confidence</div>
                  </div>
                </div>

                {/* Consumer Expectations vs Experience */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                  <div style={{ padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--emerald-border)', background: 'var(--emerald-light)' }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--emerald-hover)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                      Customer Expectation
                    </div>
                    <div style={{ fontSize: 13, color: '#065F46' }}>
                      {analysis.consumer_expectations || `Expects ${activeReport.brand_promise} at all times.`}
                    </div>
                  </div>

                  <div style={{ padding: '14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--danger-border)', background: 'var(--danger-bg)' }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--danger-color)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                      Actual Customer Experience
                    </div>
                    <div style={{ fontSize: 13, color: '#991B1B' }}>
                      {analysis.actual_consumer_experiences || 'Experiences degradation in consistency.'}
                    </div>
                  </div>
                </div>

                {/* Supporting Consumer Evidence */}
                {analysis.supporting_excerpts?.length > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                      Supporting Consumer Evidence (Excerpts)
                    </div>
                    {analysis.supporting_excerpts.slice(0, 4).map((quote, idx) => (
                      <div key={idx} className="excerpt-quote">
                        "{quote}"
                      </div>
                    ))}
                  </div>
                )}

                {/* Recommended Department Actions */}
                <div style={{ padding: '16px', background: 'var(--soft-white)', borderRadius: 'var(--radius-md)', border: '1px solid var(--cool-gray)', marginBottom: 24 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
                    Recommended Action & Assigned Departments
                  </div>
                  <div style={{ fontSize: 13.5, color: 'var(--text-main)', marginBottom: 10 }}>
                    {analysis.experiment_action || 'Review production schedule and quality control check points across shifts.'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 12, color: 'var(--muted-slate)', fontWeight: 600 }}>Relevant Departments:</span>
                    {(analysis.relevant_departments || ['Quality Control', 'Operations']).map((dep, i) => (
                      <span key={i} className="badge badge-blue">
                        {dep}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action Button: Generate Emails */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--cool-gray)', paddingTop: 16 }}>
                  <div style={{ fontSize: 12, color: 'var(--muted-slate)' }}>
                    Disclaimers: Reviews reflect observed feedback patterns. Confirm root causes internally before major capital expenditures.
                  </div>
                  <button
                    className="btn btn-primary"
                    onClick={() => handleGenerateEmails(activeReport.id)}
                    disabled={generatingEmails}
                  >
                    {generatingEmails ? (
                      <><span className="spinner" /> Generating Action Emails...</>
                    ) : (
                      <><Mail size={15} /> Generate Department Action Emails <ArrowRight size={14} /></>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
