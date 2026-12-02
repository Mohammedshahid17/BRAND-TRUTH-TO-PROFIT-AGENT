// TrustGapCard.jsx
import { AlertTriangle, Info } from 'lucide-react'
import { ConfidenceBadge } from './ConfidenceBadge'

export function TrustGapCard({ analysis, confidence, reviewCounts, primaryTheme, isSample }) {
  if (!analysis) return null

  const negCount = reviewCounts?.primary_negative ?? 0
  const totalBaseline = reviewCounts?.baseline_total ?? 0

  const mentionRate = totalBaseline > 0
    ? ((negCount / totalBaseline) * 100).toFixed(1)
    : '0.0'

  return (
    <div className="trust-gap-card">
      {isSample && <span className="sample-label">ILLUSTRATIVE SAMPLE DATA</span>}

      <div style={{ marginTop: isSample ? 16 : 0 }}>
        <div className="gap-label">Brand Promise</div>
        <div className="gap-promise">"{analysis.possible_gap?.split('.')[0] || '—'}"</div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <AlertTriangle size={16} color="var(--warning)" />
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
            Possible Trust Gap Detected
          </span>
          {confidence && <ConfidenceBadge level={confidence.level} />}
          {analysis.ai_powered && (
            <span className="badge badge-blue">AI Analysis</span>
          )}
          {!analysis.ai_powered && (
            <span className="badge badge-gray">Keyword Fallback</span>
          )}
        </div>

        <div className="gap-finding">{analysis.possible_gap}</div>

        {/* Evidence numbers */}
        <div style={{ display: 'flex', gap: 24, marginBottom: 16, flexWrap: 'wrap' }}>
          <div>
            <div className="gap-label">Negative Mentions</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--warning)' }}>{negCount}</div>
          </div>
          <div>
            <div className="gap-label">Total Reviews</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>{totalBaseline}</div>
          </div>
          <div>
            <div className="gap-label">Mention Rate</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>{mentionRate}%</div>
          </div>
        </div>

        {/* Evidence summary */}
        {analysis.evidence_summary && (
          <div style={{ marginBottom: 14 }}>
            <div className="gap-label" style={{ marginBottom: 6 }}>Evidence Summary</div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              {analysis.evidence_summary}
            </p>
          </div>
        )}

        {/* Supporting excerpts */}
        {analysis.supporting_excerpts?.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div className="gap-label" style={{ marginBottom: 8 }}>Supporting Review Excerpts</div>
            {analysis.supporting_excerpts.slice(0, 5).map((excerpt, i) => (
              <div key={i} className="excerpt-block">
                "{excerpt}"
              </div>
            ))}
          </div>
        )}

        {/* Confidence reason */}
        {confidence?.reason && (
          <div className="notice notice-info" style={{ marginBottom: 14 }}>
            <Info size={14} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{confidence.reason}</span>
          </div>
        )}

        {/* Disclaimer */}
        <div className="notice notice-warning">
          <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>Reviews show a possible pattern. They do not confirm the cause.</span>
        </div>
      </div>
    </div>
  )
}
