// Dashboard.jsx – Executive Overview Dashboard
import { useState, useEffect } from 'react'
import {
  Building2,
  FileSpreadsheet,
  AlertTriangle,
  Mail,
  ArrowRight,
  PlusCircle,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react'
import { api } from '../api'

export function Dashboard({ onNavigate, onSelectReport }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadDashboard()
  }, [])

  async function loadDashboard() {
    setLoading(true)
    try {
      const data = await api.dashboard.stats()
      setStats(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const severityClass = {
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
            <div className="page-title">Executive Dashboard</div>
            <div className="page-subtitle">
              Monitor brand promises, consumer feedback truth gaps, and department action workflows.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('brand-profile')}>
              <Building2 size={14} /> Brand Profiles
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => onNavigate('consumer-feedback')}>
              <PlusCircle size={14} /> New Feedback Analysis
            </button>
          </div>
        </div>
      </div>

      <div className="page-body">
        {error && <div className="error-box">{error}</div>}

        {/* Quick Stats Grid */}
        <div className="grid-4" style={{ marginBottom: 24 }}>
          <div className="stat-card">
            <div className="stat-card-label">Brand Profiles</div>
            <div className="stat-card-value">{loading ? '—' : stats?.total_brand_profiles ?? 0}</div>
            <div className="stat-card-sub">Active brand configurations</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-label">Truth Gap Reports</div>
            <div className="stat-card-value">{loading ? '—' : stats?.total_reports ?? 0}</div>
            <div className="stat-card-sub">Completed AI analyses</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-label">Critical / High Gaps</div>
            <div className="stat-card-value" style={{ color: stats?.critical_truth_gaps > 0 ? 'var(--danger-color)' : 'var(--emerald-green)' }}>
              {loading ? '—' : stats?.critical_truth_gaps ?? 0}
            </div>
            <div className="stat-card-sub">Requiring immediate action</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-label">Action Emails Sent</div>
            <div className="stat-card-value accent">{loading ? '—' : stats?.emails_sent ?? 0}</div>
            <div className="stat-card-sub">
              {stats?.emails_pending_approval ?? 0} pending review
            </div>
          </div>
        </div>

        {/* Quick Action Banner */}
        <div className="card" style={{ marginBottom: 28, background: 'linear-gradient(135deg, #101828 0%, #1D2939 100%)', color: '#FFFFFF', border: 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--emerald-green)', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
                <Sparkles size={14} /> AI-Powered Truth-to-Profit Workflow
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#FFFFFF', marginBottom: 4 }}>
                Identify Gaps Between Brand Claims & Customer Experiences
              </h2>
              <p style={{ fontSize: 13, color: '#94A3B8', maxWidth: 640 }}>
                Define what your brand promises, feed consumer reviews into the AI engine, generate audit reports, and dispatch department-specific action emails via Gmail.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-primary" onClick={() => onNavigate('consumer-feedback')}>
                Start Analysis <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Content Columns: Recent Reports & Recent Profiles */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1.2fr', gap: 20 }}>
          {/* Left: Recent Truth Gap Reports */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Recent Truth Gap Reports</div>
              <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('truth-gap-reports')}>
                View All Reports <ArrowRight size={13} />
              </button>
            </div>

            {loading ? (
              <div className="loading-row"><span className="spinner" /> Loading reports...</div>
            ) : !stats?.recent_reports?.length ? (
              <div className="empty-state" style={{ padding: '32px 16px' }}>
                <FileSpreadsheet size={36} />
                <h3>No reports generated yet</h3>
                <p>Run your first consumer feedback analysis to generate a report.</p>
                <button className="btn btn-secondary btn-sm" style={{ marginTop: 14 }} onClick={() => onNavigate('consumer-feedback')}>
                  Analyze Feedback
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {stats.recent_reports.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--cool-gray)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      cursor: 'pointer',
                      transition: 'border-color 150ms ease',
                    }}
                    onClick={() => {
                      if (onSelectReport) onSelectReport(r.id)
                      onNavigate('truth-gap-reports')
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-main)' }}>{r.brand_name}</span>
                        <span className={`badge ${severityClass[r.severity] || 'badge-gray'}`}>
                          {r.severity} Severity
                        </span>
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--muted-slate)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        "{r.brand_promise}"
                      </div>
                      <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 4 }}>
                        {new Date(r.created_at).toLocaleDateString()} · {r.analysis_data?.review_counts?.total ?? 0} reviews analyzed
                      </div>
                    </div>
                    <button className="btn btn-secondary btn-sm" style={{ flexShrink: 0 }}>
                      View <ArrowRight size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Brand Profiles & Email Activity */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Brand Profiles Widget */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Saved Brand Profiles</div>
                <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('brand-profile')}>
                  Manage <ArrowRight size={13} />
                </button>
              </div>

              {!stats?.recent_profiles?.length ? (
                <div style={{ fontSize: 13, color: 'var(--muted-slate)' }}>No saved brand profiles.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {stats.recent_profiles.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        padding: '12px 14px',
                        background: 'var(--soft-white)',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--cool-gray)',
                      }}
                    >
                      <div style={{ fontWeight: 650, fontSize: 13.5, color: 'var(--text-main)' }}>{p.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--emerald-hover)', fontWeight: 500, marginTop: 2 }}>
                        "{p.promise}"
                      </div>
                      {p.industry && (
                        <div style={{ fontSize: 11, color: 'var(--muted-slate)', marginTop: 4 }}>
                          Industry: {p.industry}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Email Activity Widget */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Recent Action Emails</div>
                <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('ai-action-emails')}>
                  View All <ArrowRight size={13} />
                </button>
              </div>

              {!stats?.recent_emails?.length ? (
                <div style={{ fontSize: 13, color: 'var(--muted-slate)' }}>
                  No action emails generated yet. Open a Truth Gap Report to generate action emails.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {stats.recent_emails.map((e) => (
                    <div
                      key={e.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: 12.5,
                        padding: '8px 10px',
                        borderBottom: '1px solid var(--cool-gray)',
                      }}
                    >
                      <div>
                        <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{e.department}</span>
                        <div style={{ fontSize: 11, color: 'var(--muted-slate)' }}>{e.recipient_email || 'No email set'}</div>
                      </div>
                      <span className={`badge status-${(e.status || 'generated').toLowerCase()}`}>
                        {e.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
