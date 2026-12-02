// Overview.jsx
import { Search, AlertTriangle, TrendingDown, FlaskConical, ChevronRight, Info } from 'lucide-react'

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <div className="gap-label" style={{ marginBottom: 8 }}>{label}</div>
      <div className={`card-value${accent ? ' accent' : ''}`}>{value}</div>
      {sub && <div className="text-muted" style={{ fontSize: 12, marginTop: 6 }}>{sub}</div>}
    </div>
  )
}

export function Overview({ analysisResult, onNavigate }) {
  const r = analysisResult

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Overview</div>
        <div className="page-subtitle">Brand Trust-to-Profit analysis summary</div>
      </div>

      <div className="page-body">
        {!r && (
          <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <Search size={40} style={{ color: 'var(--accent)', opacity: 0.6, marginBottom: 16 }} />
            <h2 style={{ fontSize: 18, marginBottom: 10, color: 'var(--text-primary)' }}>
              No investigation yet
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 24, lineHeight: 1.7 }}>
              Start by investigating a brand promise against real customer reviews.<br />
              Load the sample bakery to see how it works.
            </p>
            <button className="btn btn-primary btn-lg" onClick={() => onNavigate('investigate')}>
              <Search size={16} /> Start Investigation
            </button>
          </div>
        )}

        {r && (
          <>
            {r.is_sample_data && (
              <div className="notice notice-warning" style={{ marginBottom: 20 }}>
                <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                <span>
                  <strong>ILLUSTRATIVE SAMPLE DATA</strong> — This is not real customer feedback.
                  All sales figures are <strong>ESTIMATED SAMPLE SALES — NOT ACTUAL BUSINESS RECORDS</strong>.
                </span>
              </div>
            )}

            <div className="stat-cards-row">
              <StatCard
                label="Business"
                value={r.business_name}
                sub="Under investigation"
              />
              <StatCard
                label="Baseline Reviews"
                value={r.review_counts?.baseline_total ?? '—'}
                sub={r.baseline_period || 'Baseline period'}
              />
              <StatCard
                label="Neg. Signals"
                value={r.primary_negative_count ?? '—'}
                sub={`${r.themes?.[r.primary_theme]?.label || 'Primary theme'} theme`}
                accent
              />
              <StatCard
                label="Confidence"
                value={r.confidence?.level ?? '—'}
                sub={r.confidence?.level === 'HIGHER' ? 'Recurring pattern' : 'Limited evidence'}
              />
            </div>

            {/* Promise */}
            <div className="card mb-16" style={{ marginBottom: 16 }}>
              <div className="gap-label">Brand Promise</div>
              <div style={{ fontSize: 16, color: 'var(--accent)', fontStyle: 'italic', marginTop: 4 }}>
                "{r.brand_promise}"
              </div>
            </div>

            {/* Analysis summary */}
            {r.analysis && (
              <div className="card mb-16" style={{ marginBottom: 16 }}>
                <div className="card-header">
                  <div className="card-title">Possible Trust Gap</div>
                  <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('investigate')}>
                    View Full Analysis <ChevronRight size={13} />
                  </button>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.7, marginBottom: 12 }}>
                  {r.analysis.possible_gap}
                </p>
                <div className="notice notice-warning">
                  <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                  <span>Reviews show a possible pattern. They do not confirm the cause.</span>
                </div>
              </div>
            )}

            {/* Experiment status */}
            {r.sample_experiment && (
              <div className="card mb-16" style={{ marginBottom: 16 }}>
                <div className="card-header">
                  <div className="card-title">Experiment Status</div>
                  <span className="badge badge-blue">{r.sample_experiment.status || 'Proposed'}</span>
                </div>
                <div style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 500 }}>
                  {r.sample_experiment.title}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 6 }}>
                  {r.sample_experiment.suggested_action}
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: 14 }}
                  onClick={() => onNavigate('experiment')}
                >
                  <FlaskConical size={13} /> View Experiment
                </button>
              </div>
            )}

            {/* Results quick summary */}
            {r.comparison && (
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Latest Results</div>
                  <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('results')}>
                    Full Results <ChevronRight size={13} />
                  </button>
                </div>
                <div className="comparison-row">
                  <div className="stat-block">
                    <div className="stat-label">Baseline Rate</div>
                    <div className="stat-value">{r.comparison.baseline_rate_pct}%</div>
                    <div className="stat-sub">{r.comparison.baseline_negative}/{r.comparison.baseline_total} reviews</div>
                  </div>
                  <div className="comparison-vs">VS</div>
                  <div className="stat-block">
                    <div className="stat-label">Trial Rate</div>
                    <div className={`stat-value stat-change-${r.comparison.direction}`}>
                      {r.comparison.trial_rate_pct}%
                    </div>
                    <div className="stat-sub">{r.comparison.trial_negative}/{r.comparison.trial_total} reviews</div>
                  </div>
                </div>
                <div className="notice notice-info" style={{ marginTop: 14 }}>
                  <Info size={14} style={{ flexShrink: 0 }} />
                  <span>This small comparison does not prove the change caused the difference.</span>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
