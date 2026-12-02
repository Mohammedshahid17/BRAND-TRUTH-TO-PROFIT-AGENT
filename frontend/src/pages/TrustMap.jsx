// TrustMap.jsx
import { useState } from 'react'
import { Map, AlertTriangle } from 'lucide-react'
import { TrustLeakMap } from '../components/ThemeBar'

export function TrustMap({ analysisResult }) {
  const [selected, setSelected] = useState(null)

  if (!analysisResult) {
    return (
      <div>
        <div className="page-header">
          <div className="page-title">Trust Leak Map</div>
          <div className="page-subtitle">Visual breakdown of trust signal themes</div>
        </div>
        <div className="page-body">
          <div className="empty-state">
            <Map size={48} />
            <h3>No analysis yet</h3>
            <p>Run an investigation first to see the Trust Leak Map.</p>
          </div>
        </div>
      </div>
    )
  }

  const themes = analysisResult.themes || {}
  const trialThemes = analysisResult.trial_themes || {}

  // Count total negatives across all themes
  const totalNeg = Object.values(themes).reduce((s, t) => s + t.negative, 0)

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Trust Leak Map</div>
        <div className="page-subtitle">
          Click a theme bar to see supporting review excerpts.
        </div>
      </div>

      <div className="page-body">
        {analysisResult.is_sample_data && (
          <div className="notice notice-warning" style={{ marginBottom: 20 }}>
            <AlertTriangle size={14} style={{ flexShrink: 0 }} />
            <strong>ILLUSTRATIVE SAMPLE DATA — Not real customer feedback.</strong>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Baseline map */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Baseline Signal Map</div>
              <span className="badge badge-gray">{analysisResult.review_counts?.baseline_total || 0} reviews</span>
            </div>
            {totalNeg === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No negative signals detected.</p>
            ) : (
              <TrustLeakMap
                themes={themes}
                selectedTheme={selected}
                onSelect={(k) => setSelected(k === selected ? null : k)}
              />
            )}
          </div>

          {/* Trial map */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Trial Signal Map</div>
              <span className="badge badge-gray">{analysisResult.review_counts?.trial_total || 0} reviews</span>
            </div>
            {Object.keys(trialThemes).length === 0 ? (
              <div className="empty-state" style={{ padding: '32px 0' }}>
                <p>No trial reviews provided.</p>
                <p style={{ marginTop: 6, fontSize: 11.5 }}>Add trial reviews in the investigation page.</p>
              </div>
            ) : (
              <TrustLeakMap
                themes={trialThemes}
                selectedTheme={selected}
                onSelect={(k) => setSelected(k === selected ? null : k)}
              />
            )}
          </div>
        </div>

        {/* Theme summary table */}
        <div className="card" style={{ marginTop: 20 }}>
          <div className="card-title" style={{ marginBottom: 14 }}>Theme Summary</div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Theme', 'Baseline Neg.', 'Baseline Pos.', 'Trial Neg.', 'Trial Pos.'].map(h => (
                  <th key={h} style={{ padding: '6px 12px', textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(themes).map(([key, t]) => {
                const trial = trialThemes[key]
                const isMain = key === analysisResult.primary_theme
                return (
                  <tr
                    key={key}
                    style={{
                      borderBottom: '1px solid var(--border)',
                      background: isMain ? 'var(--accent-bg)' : 'transparent',
                      cursor: 'pointer',
                    }}
                    onClick={() => setSelected(key === selected ? null : key)}
                  >
                    <td style={{ padding: '8px 12px', fontWeight: isMain ? 600 : 400, color: isMain ? 'var(--accent)' : 'var(--text-primary)' }}>
                      {t.label} {isMain && '★'}
                    </td>
                    <td style={{ padding: '8px 12px', color: t.negative > 0 ? 'var(--warning)' : 'var(--text-muted)' }}>{t.negative}</td>
                    <td style={{ padding: '8px 12px', color: t.positive > 0 ? 'var(--accent)' : 'var(--text-muted)' }}>{t.positive}</td>
                    <td style={{ padding: '8px 12px', color: (trial?.negative || 0) > 0 ? 'var(--warning)' : 'var(--text-muted)' }}>{trial?.negative || 0}</td>
                    <td style={{ padding: '8px 12px', color: (trial?.positive || 0) > 0 ? 'var(--accent)' : 'var(--text-muted)' }}>{trial?.positive || 0}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
