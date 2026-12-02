// History.jsx
import { useState, useEffect } from 'react'
import { History as HistoryIcon, Save, Trash2, Edit3, AlertTriangle, CheckCircle } from 'lucide-react'
import { api } from '../api'

export function History({ analysisResult }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editNotes, setEditNotes] = useState('')
  const [noteMsg, setNoteMsg] = useState(null)

  useEffect(() => { loadHistory() }, [])

  async function loadHistory() {
    setLoading(true)
    try {
      const data = await api.history.list()
      setRecords(data.records || [])
    } catch (e) {
      setError('Could not load history: ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  async function saveCurrentAnalysis() {
    if (!analysisResult) return
    setSaving(true)
    setError(null)
    try {
      await api.history.save({
        business_name: analysisResult.business_name,
        brand_promise: analysisResult.brand_promise,
        analysis_result: analysisResult,
        experiment: analysisResult.sample_experiment || null,
        learning_notes: '',
        experiment_status: 'Proposed',
      })
      setSaved(true)
      await loadHistory()
      setTimeout(() => setSaved(false), 3000)
    } catch (e) {
      setError('Could not save: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  async function deleteRecord(id) {
    if (!confirm('Delete this record?')) return
    try {
      await api.history.delete(id)
      setRecords(r => r.filter(x => x.id !== id))
    } catch (e) {
      setError('Could not delete: ' + e.message)
    }
  }

  async function saveNotes(id) {
    try {
      await api.history.update(id, { learning_notes: editNotes })
      setRecords(r => r.map(x => x.id === id ? { ...x, learning_notes: editNotes } : x))
      setEditingId(null)
      setNoteMsg('Notes saved.')
      setTimeout(() => setNoteMsg(null), 3000)
    } catch (e) {
      setError('Could not save notes: ' + e.message)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">History</div>
        <div className="page-subtitle">Saved investigations, experiments and learning notes</div>
      </div>

      <div className="page-body">
        {/* Save current */}
        {analysisResult && (
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                  Current Analysis: {analysisResult.business_name}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                  "{analysisResult.brand_promise}"
                </div>
              </div>
              <button className="btn btn-primary" onClick={saveCurrentAnalysis} disabled={saving}>
                {saving ? <><span className="spinner" style={{ width: 14, height: 14 }} />Saving...</> : <><Save size={14} /> Save to History</>}
              </button>
            </div>
            {saved && (
              <div className="notice notice-success" style={{ marginTop: 12 }}>
                <CheckCircle size={14} style={{ flexShrink: 0 }} />
                Analysis saved successfully.
              </div>
            )}
          </div>
        )}

        {error && <div className="error-box">{error}</div>}
        {noteMsg && <div className="notice notice-success" style={{ marginBottom: 16 }}><CheckCircle size={14} style={{ flexShrink: 0 }} />{noteMsg}</div>}

        {loading && <div className="loading-row"><div className="spinner" /> Loading history…</div>}

        {!loading && records.length === 0 && (
          <div className="empty-state">
            <HistoryIcon size={48} />
            <h3>No saved records</h3>
            <p>Run an investigation and save it to build your history.</p>
          </div>
        )}

        {records.map(record => (
          <div key={record.id} className="history-row">
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="history-title">{record.business_name}</div>
              <div className="history-meta" style={{ marginBottom: 8 }}>
                "{record.brand_promise}" · Saved {new Date(record.saved_at).toLocaleDateString()}
              </div>

              {/* Confidence and reviews */}
              {record.analysis_result?.confidence && (
                <span className={`badge badge-gray`} style={{ marginRight: 8 }}>
                  {record.analysis_result.confidence.level} confidence
                </span>
              )}
              {record.analysis_result?.review_counts?.baseline_total && (
                <span className="badge badge-gray">
                  {record.analysis_result.review_counts.baseline_total} baseline reviews
                </span>
              )}
              {record.experiment_status && (
                <span className="badge badge-blue" style={{ marginLeft: 8 }}>
                  {record.experiment_status}
                </span>
              )}

              {/* Learning notes */}
              {editingId === record.id ? (
                <div style={{ marginTop: 12 }}>
                  <textarea
                    className="form-textarea"
                    style={{ minHeight: 80 }}
                    value={editNotes}
                    onChange={e => setEditNotes(e.target.value)}
                    placeholder="What did you learn from this experiment?"
                  />
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button className="btn btn-primary btn-sm" onClick={() => saveNotes(record.id)}>
                      <Save size={12} /> Save Notes
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div>
                  {record.learning_notes ? (
                    <div style={{ marginTop: 10, padding: '8px 12px', background: 'var(--bg-primary)', borderRadius: 6, fontSize: 13, color: 'var(--text-secondary)', borderLeft: '3px solid var(--accent)' }}>
                      {record.learning_notes}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>No learning notes.</div>
                  )}
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ marginTop: 6 }}
                    onClick={() => { setEditingId(record.id); setEditNotes(record.learning_notes || '') }}
                  >
                    <Edit3 size={12} /> {record.learning_notes ? 'Edit Notes' : 'Add Learning Notes'}
                  </button>
                </div>
              )}
            </div>

            <button
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--danger)', flexShrink: 0 }}
              onClick={() => deleteRecord(record.id)}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
