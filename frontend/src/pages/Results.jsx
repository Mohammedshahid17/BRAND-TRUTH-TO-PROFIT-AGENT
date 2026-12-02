// Results.jsx – Before/After comparison with Recharts
import { Info, AlertTriangle, TrendingDown, TrendingUp, Minus } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, ReferenceLine,
} from 'recharts'

function DirectionIcon({ direction }) {
  if (direction === 'improved') return <TrendingDown size={18} color="var(--accent)" />
  if (direction === 'worsened') return <TrendingUp size={18} color="var(--danger)" />
  return <Minus size={18} color="var(--text-muted)" />
}

const CHART_STYLE = {
  backgroundColor: 'transparent',
  borderRadius: 8,
}

const TOOLTIP_STYLE = {
  background: 'var(--bg-card)',
  border: '1px solid var(--border)',
  borderRadius: 8,
  color: 'var(--text-primary)',
  fontSize: 12,
}

export function Results({ analysisResult }) {
  if (!analysisResult?.comparison) {
    return (
      <div>
        <div className="page-header">
          <div className="page-title">Results</div>
          <div className="page-subtitle">Before & after comparison</div>
        </div>
        <div className="page-body">
          <div className="empty-state">
            <Info size={48} />
            <h3>No comparison data yet</h3>
            <p>Provide both baseline and trial reviews in the investigation to see results.</p>
          </div>
        </div>
      </div>
    )
  }

  const { comparison, baseline_sales, trial_sales, sales_comparison, is_sample_data,
          primary_theme, themes, trial_themes, baseline_period, trial_period } = analysisResult

  // Build negative rate chart data
  const rateData = [
    { period: baseline_period || 'Baseline', rate: comparison.baseline_rate_pct, fill: '#f59e0b' },
    { period: trial_period || 'Trial', rate: comparison.trial_rate_pct, fill: '#10b981' },
  ]

  // Build daily sales chart data if available
  let salesData = []
  if (baseline_sales || trial_sales) {
    // We only have totals/averages — show comparison bar
    salesData = [
      { period: baseline_period || 'Baseline', avg: baseline_sales?.daily_average || 0 },
      { period: trial_period || 'Trial', avg: trial_sales?.daily_average || 0 },
    ]
  }

  const themeLabel = themes?.[primary_theme]?.label || 'Primary Theme'

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Results</div>
        <div className="page-subtitle">
          Before & after comparison — {baseline_period || 'Baseline'} vs {trial_period || 'Trial'}
        </div>
      </div>

      <div className="page-body">
        {is_sample_data && (
          <div className="notice notice-warning" style={{ marginBottom: 20 }}>
            <AlertTriangle size={14} style={{ flexShrink: 0 }} />
            <strong>ILLUSTRATIVE SAMPLE DATA</strong> — Sales figures are <strong>ESTIMATED SAMPLE SALES — NOT ACTUAL BUSINESS RECORDS</strong>.
          </div>
        )}

        {/* Main comparison */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-title" style={{ marginBottom: 16 }}>
            {themeLabel} Negative Review Rate — Before vs After
          </div>

          <div className="comparison-row" style={{ marginBottom: 24 }}>
            <div className="stat-block">
              <div className="stat-label">Baseline ({baseline_period || 'Before'})</div>
              <div className="stat-value">{comparison.baseline_rate_pct}%</div>
              <div className="stat-sub">{comparison.baseline_negative} of {comparison.baseline_total} reviews</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div className="comparison-vs" style={{ marginBottom: 8 }}>VS</div>
              <DirectionIcon direction={comparison.direction} />
              <div style={{
                fontSize: 14, fontWeight: 700, marginTop: 4,
                color: comparison.direction === 'improved' ? 'var(--accent)'
                  : comparison.direction === 'worsened' ? 'var(--danger)' : 'var(--text-muted)',
              }}>
                {comparison.pp_change_display > 0 ? '+' : ''}{comparison.pp_change_display} pp
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>percentage points</div>
            </div>
            <div className="stat-block">
              <div className="stat-label">Trial ({trial_period || 'After'})</div>
              <div className={`stat-value stat-change-${comparison.direction}`}>
                {comparison.trial_rate_pct}%
              </div>
              <div className="stat-sub">{comparison.trial_negative} of {comparison.trial_total} reviews</div>
            </div>
          </div>

          {/* Bar chart */}
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={rateData} style={CHART_STYLE} barSize={48}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="period" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 'auto']} unit="%" />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v}%`, 'Negative rate']} />
              <Bar dataKey="rate" fill="#f59e0b" radius={[4, 4, 0, 0]}>
                {rateData.map((entry, index) => (
                  <rect key={index} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {comparison.relative_change_pct !== null && (
            <div style={{ marginTop: 12, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Relative change: {comparison.relative_change_pct > 0 ? '+' : ''}{comparison.relative_change_pct}% —{' '}
              <strong>percentage-point change ({comparison.pp_change_display > 0 ? '+' : ''}{comparison.pp_change_display} pp)</strong> is different from relative percentage change.
            </div>
          )}
        </div>

        {/* Sales comparison */}
        {(baseline_sales || trial_sales) && (
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-title" style={{ marginBottom: 4 }}>
              Daily Sales Comparison
              {is_sample_data && <span className="sample-label">ESTIMATED SAMPLE SALES</span>}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 16 }}>
              {is_sample_data
                ? 'ESTIMATED SAMPLE SALES — NOT ACTUAL BUSINESS RECORDS'
                : 'BUSINESS-PROVIDED RECORDS'}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
              {baseline_sales && (
                <div className="stat-block">
                  <div className="stat-label">Baseline Total</div>
                  <div className="stat-value" style={{ fontSize: 20 }}>£{baseline_sales.total?.toLocaleString()}</div>
                  <div className="stat-sub">{baseline_sales.days} days · avg £{baseline_sales.daily_average}/day</div>
                </div>
              )}
              {trial_sales && (
                <div className="stat-block">
                  <div className="stat-label">Trial Total</div>
                  <div className="stat-value" style={{ fontSize: 20 }}>£{trial_sales.total?.toLocaleString()}</div>
                  <div className="stat-sub">{trial_sales.days} days · avg £{trial_sales.daily_average}/day</div>
                </div>
              )}
              {sales_comparison && (
                <div className="stat-block">
                  <div className="stat-label">Daily Avg Change</div>
                  <div className={`stat-value stat-change-${sales_comparison.daily_avg_change >= 0 ? 'improved' : 'worsened'}`} style={{ fontSize: 20 }}>
                    {sales_comparison.daily_avg_change >= 0 ? '+' : ''}£{sales_comparison.daily_avg_change.toFixed(2)}
                  </div>
                  <div className="stat-sub">
                    {sales_comparison.relative_change_pct !== null
                      ? `${sales_comparison.relative_change_pct > 0 ? '+' : ''}${sales_comparison.relative_change_pct}% relative`
                      : '—'}
                  </div>
                </div>
              )}
            </div>

            {salesData.length > 0 && (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={salesData} barSize={40}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="period" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} unit="£" />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`£${v}`, 'Daily avg']} />
                  <Bar dataKey="avg" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Daily Avg" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        )}

        {/* Disclaimers */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="notice notice-warning">
            <AlertTriangle size={14} style={{ flexShrink: 0 }} />
            <span>This small comparison does not prove the change caused the difference.</span>
          </div>
          <div className="notice notice-info">
            <Info size={14} style={{ flexShrink: 0 }} />
            <span>
              Do not claim that the experiment caused any improvement. Many factors affect customer reviews.
              Treat this as a learning signal, not a confirmed result.
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
