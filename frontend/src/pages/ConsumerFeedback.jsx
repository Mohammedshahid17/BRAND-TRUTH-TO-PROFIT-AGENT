// ConsumerFeedback.jsx – Dedicated Consumer Feedback Ingestion & Analysis Page
import { useState, useEffect, useRef } from 'react'
import {
  MessageSquareQuote,
  Upload,
  FileText,
  Building2,
  Sparkles,
  Download,
  RotateCcw,
  Search,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react'
import { api } from '../api'

export function ConsumerFeedback({
  initialProfileId,
  onNavigate,
  onAnalysisSuccess,
}) {
  const [profiles, setProfiles] = useState([])
  const [selectedProfileId, setSelectedProfileId] = useState(initialProfileId || '')
  const [feedbackText, setFeedbackText] = useState('')
  const [useAi, setUseAi] = useState(true)
  const [uploadedFile, setUploadedFile] = useState(null)
  const [parsedCount, setParsedCount] = useState(0)

  const [loading, setLoading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    loadProfiles()
  }, [])

  useEffect(() => {
    if (initialProfileId) setSelectedProfileId(initialProfileId)
  }, [initialProfileId])

  async function loadProfiles() {
    setLoading(true)
    try {
      const data = await api.profiles.list()
      const list = data.profiles || []
      setProfiles(list)
      if (list.length > 0 && !selectedProfileId) {
        setSelectedProfileId(list[0].id)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const selectedProfile = profiles.find((p) => p.id === selectedProfileId)

  // Calculate review count from textarea
  useEffect(() => {
    const lines = feedbackText.split('\n').filter((l) => l.trim().length > 0)
    setParsedCount(lines.length)
  }, [feedbackText])

  async function handleFileUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    setLoading(true)
    try {
      const res = await api.feedback.uploadFile(file)
      setUploadedFile(file.name)
      // Format reviews into textarea
      const formatted = res.reviews
        .map((r) => (r.date ? `${r.date} | ${r.text}` : r.text))
        .join('\n')
      setFeedbackText(formatted)
    } catch (err) {
      setError(`Failed to parse file: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  async function loadSampleSunriseReviews() {
    setError(null)
    try {
      const sample = await api.sample()
      // Ensure Sunrise Bakery is selected
      const sunriseProfile = profiles.find((p) =>
        p.name.toLowerCase().includes('sunrise')
      )
      if (sunriseProfile) {
        setSelectedProfileId(sunriseProfile.id)
      }

      const formatted = sample.baseline_reviews
        .map((r) => (r.date ? `${r.date} | ${r.text}` : r.text))
        .join('\n')
      setFeedbackText(formatted)
      setUploadedFile(null)
    } catch (err) {
      setError(err.message)
    }
  }

  function handleClear() {
    setFeedbackText('')
    setUploadedFile(null)
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleAnalyze() {
    if (!selectedProfileId) {
      setError('Please select a Brand Profile first.')
      return
    }
    if (!feedbackText.trim()) {
      setError('Please paste reviews or upload a file containing consumer feedback.')
      return
    }

    setError(null)
    setAnalyzing(true)

    try {
      const payload = {
        brand_profile_id: selectedProfileId,
        feedback_text: feedbackText,
        use_ai: useAi,
      }

      const report = await api.feedback.analyse(payload)
      if (onAnalysisSuccess) {
        onAnalysisSuccess(report)
      }
      // Navigate directly to the newly generated report
      onNavigate('truth-gap-reports')
    } catch (err) {
      setError(`Analysis Error: ${err.message}`)
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div className="page-title">Consumer Feedback Ingestion</div>
            <div className="page-subtitle">
              Input authentic customer feedback to evaluate alignment against the brand's promises.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-secondary btn-sm" onClick={loadSampleSunriseReviews}>
              <Download size={14} /> Load Sample 42 Reviews
            </button>
            <button className="btn btn-secondary btn-sm" onClick={handleClear}>
              <RotateCcw size={14} /> Clear Input
            </button>
          </div>
        </div>
      </div>

      <div className="page-body">
        {error && <div className="error-box">{error}</div>}

        {/* Step 1: Brand Selection Bar */}
        <div className="card" style={{ marginBottom: 20, padding: 18, backgroundColor: 'var(--white)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: 20, alignItems: 'center' }}>
            <div>
              <label className="form-label" style={{ marginBottom: 6 }}>1. Select Target Brand Profile</label>
              {profiles.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--muted-slate)' }}>
                  No profiles available. <a href="#brand-profile" onClick={(e) => { e.preventDefault(); onNavigate('brand-profile') }} style={{ color: 'var(--emerald-hover)', fontWeight: 600 }}>Create one here</a>.
                </div>
              ) : (
                <select
                  className="form-select"
                  value={selectedProfileId}
                  onChange={(e) => setSelectedProfileId(e.target.value)}
                  style={{ fontWeight: 600 }}
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — "{p.promise}"
                    </option>
                  ))}
                </select>
              )}
            </div>

            {selectedProfile && (
              <div style={{ padding: '10px 14px', background: 'var(--soft-white)', borderRadius: 'var(--radius-md)', border: '1px solid var(--cool-gray)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted-slate)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Retrieved Brand Promise:
                </div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--emerald-hover)', marginTop: 2 }}>
                  "{selectedProfile.promise}"
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--muted-slate)', marginTop: 3 }}>
                  Brand: <strong>{selectedProfile.name}</strong> · Audience: {selectedProfile.target_audience || 'General Consumers'}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Step 2: Feedback Input & File Upload */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 24 }}>
          {/* Main Feedback Text Area */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div className="form-label" style={{ marginBottom: 0 }}>
                2. Paste Customer Reviews / Feedback
              </div>
              <span className="badge badge-gray" style={{ fontSize: 11 }}>
                {parsedCount} review{parsedCount === 1 ? '' : 's'} detected
              </span>
            </div>

            <textarea
              className="form-textarea"
              style={{ minHeight: 260, fontSize: 13, lineHeight: 1.6 }}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder={`Paste customer reviews, one per line:\n\n2026-10-01 | Great fresh sourdough this morning!\n2026-10-04 | Bread felt dry and stale when I picked it up around 6pm.\n2026-10-08 | Friendly staff, but evening bread was hard.`}
            />
            <div className="form-hint" style={{ marginTop: 8 }}>
              Each line is treated as an individual consumer feedback entry. Dates are optional (<code>YYYY-MM-DD | Review text</code>).
            </div>
          </div>

          {/* Right Column: Upload CSV/TXT or AI Options */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Upload Box */}
            <div className="card">
              <div className="form-label" style={{ marginBottom: 10 }}>Or Upload Feedback File</div>

              <div
                className="file-drop-zone"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={28} style={{ color: 'var(--emerald-green)', margin: '0 auto 8px' }} />
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-main)' }}>
                  {uploadedFile ? uploadedFile : 'Click to Upload CSV or TXT'}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--muted-slate)', marginTop: 4 }}>
                  Supports CSV (with text/review columns) or plain text files
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt"
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                />
              </div>

              {uploadedFile && (
                <div className="notice notice-success" style={{ marginTop: 12, padding: '8px 12px' }}>
                  <CheckCircle size={14} style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: 12 }}>Loaded from: <strong>{uploadedFile}</strong></span>
                </div>
              )}
            </div>

            {/* AI Engine Setting */}
            <div className="card">
              <div className="form-label" style={{ marginBottom: 10 }}>Analysis Intelligence</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  onClick={() => setUseAi(!useAi)}
                  style={{
                    width: 36,
                    height: 20,
                    backgroundColor: useAi ? 'var(--emerald-green)' : 'var(--cool-gray)',
                    borderRadius: 10,
                    cursor: 'pointer',
                    position: 'relative',
                    transition: '200ms ease',
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 2,
                      left: useAi ? 18 : 2,
                      width: 16,
                      height: 16,
                      backgroundColor: '#FFFFFF',
                      borderRadius: '50%',
                      transition: '200ms ease',
                    }}
                  />
                </div>
                <span style={{ fontSize: 12.5, color: 'var(--text-main)', fontWeight: 500 }}>
                  {useAi ? 'Gemini AI Deep Analysis' : 'Fast Keyword Engine'}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--muted-slate)', marginTop: 8 }}>
                AI analyzes subtle sentiment, expectations, and extracts evidence quotes.
              </div>
            </div>
          </div>
        </div>

        {/* Action Button Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            className="btn btn-primary btn-lg"
            onClick={handleAnalyze}
            disabled={analyzing || parsedCount === 0}
          >
            {analyzing ? (
              <>
                <span className="spinner" /> Analyzing Truth Gap with AI...
              </>
            ) : (
              <>
                <Sparkles size={16} /> Run Truth Gap Analysis ({parsedCount} Reviews)
              </>
            )}
          </button>

          {analyzing && (
            <div style={{ fontSize: 13, color: 'var(--muted-slate)' }}>
              Comparing brand claims against consumer feedback...
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
