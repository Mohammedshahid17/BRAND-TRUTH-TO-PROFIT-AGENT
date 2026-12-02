// Investigate.jsx – Streamlined, low-input investigation interface
import { useState } from 'react'
import { Search, Download, AlertTriangle, Info, CheckCircle, ChevronDown, ChevronUp, Sparkles } from 'lucide-react'
import { api } from '../api'
import { TrustGapCard } from '../components/TrustGapCard'

function parseReviewLines(raw) {
  if (!raw) return []
  return raw
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const match = line.match(/^(\d{4}-\d{2}-\d{2})\s*\|\s*(.+)$/)
      if (match) return { date: match[1], text: match[2].trim() }
      return { date: null, text: line }
    })
}

function parseSalesList(raw) {
  if (!raw) return []
  return raw
    .split(/[\n,]+/)
    .map(s => parseFloat(s.trim()))
    .filter(n => !isNaN(n))
}

export function Investigate({ onAnalysisComplete, lastResult }) {
  const [form, setForm] = useState({
    businessName: '',
    brandPromise: '',
    baselineReviews: '',
    trialReviews: '',
    baselineSales: '',
    trialSales: '',
    baselinePeriod: '',
    trialPeriod: '',
    useAi: true,
  })
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(lastResult || null)

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))
  const toggle = (key) => () => setForm(f => ({ ...f, [key]: !f[key] }))

  async function loadSample() {
    try {
      const sample = await api.sample()
      const fmtReviews = (arr) =>
        (arr || []).map(r => r.date ? `${r.date} | ${r.text}` : r.text).join('\n')
      setForm({
        businessName: sample.business_name,
        brandPromise: sample.brand_promise,
        baselineReviews: fmtReviews(sample.baseline_reviews),
        trialReviews: fmtReviews(sample.trial_reviews),
        baselineSales: (sample.baseline_sales?.daily_sales || []).join(', '),
        trialSales: (sample.trial_sales?.daily_sales || []).join(', '),
        baselinePeriod: sample.baseline_period || '',
        trialPeriod: sample.trial_period || '',
        useAi: true,
      })
      setResult(null)
      setError(null)
    } catch (e) {
      setError('Could not load sample data: ' + e.message)
    }
  }

  async function analyse() {
    setError(null)
    setLoading(true)
    setResult(null)
    try {
      const baseline = parseReviewLines(form.baselineReviews)
      const trial = parseReviewLines(form.trialReviews)
      if (baseline.length === 0) throw new Error('Please enter at least one review in Customer Reviews.')

      const payload = {
        business_name: form.businessName.trim() || 'My Business',
        brand_promise: form.brandPromise.trim() || 'Quality Customer Service & Fresh Products',
        baseline_reviews: baseline,
        trial_reviews: trial,
        baseline_period: form.baselinePeriod || null,
        trial_period: form.trialPeriod || null,
        use_ai: form.useAi,
        is_sample_data: form.businessName.toLowerCase().includes('sunrise bakery'),
      }

      const bSales = parseSalesList(form.baselineSales)
      if (bSales.length > 0) {
        payload.baseline_sales = {
          daily_sales: bSales,
          label: payload.is_sample_data
            ? 'ESTIMATED SAMPLE SALES — NOT ACTUAL BUSINESS RECORDS'
            : 'BUSINESS-PROVIDED RECORDS',
          period: form.baselinePeriod || null,
        }
      }

      const tSales = parseSalesList(form.trialSales)
      if (tSales.length > 0) {
        payload.trial_sales = {
          daily_sales: tSales,
          label: payload.is_sample_data
            ? 'ESTIMATED SAMPLE SALES — NOT ACTUAL BUSINESS RECORDS'
            : 'BUSINESS-PROVIDED RECORDS',
          period: form.trialPeriod || null,
        }
      }

      const data = await api.analyse(payload)
      if (data.is_sample_data) {
        const sample = await api.sample()
        data.sample_experiment = sample.sample_experiment
      }
      setResult(data)
      onAnalysisComplete(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const reviewCount = parseReviewLines(form.baselineReviews).length

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div className="page-title">Investigate Promise</div>
            <div className="page-subtitle">
              Enter your brand promise and paste customer reviews to uncover trust gaps.
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={loadSample}>
            <Download size={14} /> Load Sample Bakery (1-Click)
          </button>
        </div>
      </div>

      <div className="page-body">
        {/* Streamlined Main Card */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Business Name</label>
              <input
                className="form-input"
                value={form.businessName}
                onChange={set('businessName')}
                placeholder="e.g. Sunrise Bakery"
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Brand Promise</label>
              <input
                className="form-input"
                value={form.brandPromise}
                onChange={set('brandPromise')}
                placeholder="e.g. Fresh bread baked every morning."
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
              <label className="form-label" style={{ marginBottom: 0 }}>Customer Reviews</label>
              <span style={{ fontSize: 11.5, color: reviewCount > 0 ? 'var(--accent)' : 'var(--text-muted)' }}>
                {reviewCount} review{reviewCount === 1 ? '' : 's'} entered
              </span>
            </div>
            <textarea
              className="form-textarea"
              style={{ minHeight: 180, fontSize: 13 }}
              value={form.baselineReviews}
              onChange={set('baselineReviews')}
              placeholder={"Paste reviews here, one per line:\n\n2026-10-01 | Great bread, was fresh and warm!\n2026-10-04 | Bought in the evening, bread was dry and stale.\n2026-10-05 | Loaf didn't feel fresh at 5pm."}
            />
            <div className="form-hint">
              One review per line. Dates are optional (e.g. <code>2026-10-01 | review text</code>).
            </div>
          </div>

          {/* AI Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0 4px', borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                onClick={toggle('useAi')}
                style={{
                  width: 36, height: 20, background: form.useAi ? 'var(--accent)' : 'var(--border)',
                  borderRadius: 10, cursor: 'pointer', position: 'relative', transition: '0.2s',
                  flexShrink: 0,
                }}
              >
                <div style={{
                  position: 'absolute', top: 2, left: form.useAi ? 18 : 2,
                  width: 16, height: 16, background: '#fff', borderRadius: '50%', transition: '0.2s',
                }} />
              </div>
              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={14} color={form.useAi ? 'var(--accent)' : 'var(--text-muted)'} />
                Gemini AI Analysis (API Key Configured)
              </span>
            </div>

            {/* Optional Advanced Accordion Button */}
            <button
              className="btn btn-ghost btn-sm"
              style={{ fontSize: 12 }}
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {showAdvanced ? 'Hide Optional Comparison' : '+ Optional: Trial Comparison & Sales'}
            </button>
          </div>

          {/* Collapsible Advanced Section */}
          {showAdvanced && (
            <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px dashed var(--border)', background: 'rgba(0,0,0,0.15)', padding: 16, borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Optional Comparison Settings
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Baseline Period</label>
                  <input
                    className="form-input"
                    value={form.baselinePeriod}
                    onChange={set('baselinePeriod')}
                    placeholder="e.g. Oct 2026"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Trial Period</label>
                  <input
                    className="form-input"
                    value={form.trialPeriod}
                    onChange={set('trialPeriod')}
                    placeholder="e.g. Nov 2026"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Trial Reviews (Post-Experiment)</label>
                  <textarea
                    className="form-textarea"
                    style={{ minHeight: 90, fontSize: 12 }}
                    value={form.trialReviews}
                    onChange={set('trialReviews')}
                    placeholder="Optional reviews collected after your trial..."
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Estimated Daily Sales</label>
                  <textarea
                    className="form-textarea"
                    style={{ minHeight: 90, fontSize: 12 }}
                    value={form.baselineSales}
                    onChange={set('baselineSales')}
                    placeholder="Optional comma-separated daily sales (e.g. 312, 298, 340)..."
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Error Notification */}
        {error && (
          <div className="error-box">
            <AlertTriangle size={14} style={{ display: 'inline', marginRight: 6 }} />
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 28 }}>
          <button
            className="btn btn-primary btn-lg"
            onClick={analyse}
            disabled={loading}
          >
            {loading ? (
              <><span className="spinner" style={{ width: 16, height: 16 }} /> Analysing with AI...</>
            ) : (
              <><Search size={16} /> Analyse Promise</>
            )}
          </button>
          <button className="btn btn-secondary btn-lg" onClick={loadSample} disabled={loading}>
            <Download size={16} /> Load Sample Bakery
          </button>
        </div>

        {/* Loading Indicator */}
        {loading && (
          <div className="loading-row">
            <div className="spinner" />
            <span>Running analysis and identifying trust gaps...</span>
          </div>
        )}

        {/* Results Display */}
        {result && !loading && (
          <div>
            {result.is_sample_data && (
              <div className="notice notice-warning" style={{ marginBottom: 16 }}>
                <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                <strong>ILLUSTRATIVE SAMPLE DATA — This is not real customer feedback.</strong>
              </div>
            )}

            {result.analysis?.ai_powered && (
              <div className="notice notice-success" style={{ marginBottom: 16 }}>
                <CheckCircle size={14} style={{ flexShrink: 0 }} />
                <span>
                  <strong>Gemini AI Active ({result.analysis.ai_model || 'Gemini 3.1 Flash Lite'})</strong> — Intelligent business analysis complete.
                </span>
              </div>
            )}

            {!result.analysis?.ai_powered && (
              <div className="notice notice-info" style={{ marginBottom: 16 }}>
                <Info size={14} style={{ flexShrink: 0 }} />
                <span>
                  <strong>Keyword Engine Active</strong> — Pattern detection completed.
                </span>
              </div>
            )}

            <TrustGapCard
              analysis={result.analysis}
              confidence={result.confidence}
              reviewCounts={{
                ...result.review_counts,
                primary_negative: result.primary_negative_count,
              }}
              primaryTheme={result.primary_theme}
              isSample={result.is_sample_data}
            />
          </div>
        )}
      </div>
    </div>
  )
}
