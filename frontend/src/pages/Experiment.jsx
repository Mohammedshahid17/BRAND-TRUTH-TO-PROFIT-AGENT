// Experiment.jsx
import { useState } from 'react'
import { FlaskConical, AlertTriangle, CheckCircle, Edit3, Save } from 'lucide-react'

const STATUS_OPTIONS = ['Proposed', 'Reviewed', 'Trial in progress', 'Results recorded']

function StatusBadge({ status }) {
  const color = {
    'Proposed': 'badge-gray',
    'Reviewed': 'badge-blue',
    'Trial in progress': 'badge-yellow',
    'Results recorded': 'badge-green',
  }[status] || 'badge-gray'
  return <span className={`badge ${color}`}>{status}</span>
}

export function Experiment({ analysisResult }) {
  const sampleExp = analysisResult?.sample_experiment
  const aiExp = analysisResult?.analysis

  // Build initial experiment from sample or AI suggestion
  const buildInitial = () => {
    if (sampleExp) return { ...sampleExp }
    if (aiExp) return {
      title: aiExp.experiment_title || '',
      problem: aiExp.possible_gap || '',
      suggested_action: aiExp.experiment_action || '',
      reason: aiExp.experiment_reason || '',
      duration: aiExp.experiment_duration || 'One week',
      cost_category: 'Low',
      measurements: aiExp.experiment_measurements || [],
      success_indicators: [],
      limitations: aiExp.experiment_limitations || [],
      comparison_method: 'Compare negative review rate before and after.',
      status: 'Proposed',
    }
    return null
  }

  const [experiment, setExperiment] = useState(buildInitial)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [reviewed, setReviewed] = useState(false)
  const [status, setStatus] = useState(experiment?.status || 'Proposed')

  if (!analysisResult) {
    return (
      <div>
        <div className="page-header">
          <div className="page-title">Experiment</div>
          <div className="page-subtitle">Affordable experiments to close trust gaps</div>
        </div>
        <div className="page-body">
          <div className="empty-state">
            <FlaskConical size={48} />
            <h3>No experiment yet</h3>
            <p>Run an investigation first to generate an experiment suggestion.</p>
          </div>
        </div>
      </div>
    )
  }

  if (!experiment) {
    return (
      <div>
        <div className="page-header">
          <div className="page-title">Experiment</div>
          <div className="page-subtitle">Affordable experiments to close trust gaps</div>
        </div>
        <div className="page-body">
          <div className="empty-state">
            <FlaskConical size={48} />
            <h3>No experiment generated</h3>
            <p>The analysis did not produce a specific experiment. Try running a new investigation.</p>
          </div>
        </div>
      </div>
    )
  }

  function startEdit() {
    setEditForm({ ...experiment })
    setEditing(true)
  }

  function saveEdit() {
    setExperiment({ ...editForm })
    setEditing(false)
  }

  function markReviewed() {
    const next = 'Reviewed'
    setStatus(next)
    setReviewed(true)
    setExperiment(e => ({ ...e, status: next }))
  }

  function changeStatus(s) {
    setStatus(s)
    setExperiment(e => ({ ...e, status: s }))
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Experiment</div>
        <div className="page-subtitle">One affordable experiment to test your trust gap hypothesis</div>
      </div>

      <div className="page-body">
        {analysisResult.is_sample_data && (
          <div className="notice notice-warning" style={{ marginBottom: 20 }}>
            <AlertTriangle size={14} style={{ flexShrink: 0 }} />
            <strong>ILLUSTRATIVE SAMPLE DATA</strong>
          </div>
        )}

        {/* Status row */}
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="experiment-status-row">
            <StatusBadge status={status} />
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={status}
              onChange={e => changeStatus(e.target.value)}
            >
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button
              className="btn btn-primary"
              onClick={markReviewed}
              disabled={reviewed || status !== 'Proposed'}
            >
              <CheckCircle size={14} /> I Reviewed This
            </button>
            <button className="btn btn-secondary" onClick={startEdit}>
              <Edit3 size={14} /> Edit Experiment
            </button>
          </div>
          {reviewed && (
            <div className="notice notice-success" style={{ marginTop: 12 }}>
              <CheckCircle size={14} style={{ flexShrink: 0 }} />
              <span>Experiment marked as Reviewed. You control the status going forward.</span>
            </div>
          )}
        </div>

        {editing ? (
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-title" style={{ marginBottom: 16 }}>Edit Experiment</div>
            {[
              { key: 'title', label: 'Title' },
              { key: 'problem', label: 'Problem' },
              { key: 'suggested_action', label: 'Suggested Action' },
              { key: 'reason', label: 'Reason' },
              { key: 'duration', label: 'Duration' },
              { key: 'cost_category', label: 'Cost Category' },
              { key: 'comparison_method', label: 'Comparison Method' },
            ].map(({ key, label }) => (
              <div className="form-group" key={key}>
                <label className="form-label">{label}</label>
                <input
                  className="form-input"
                  value={editForm[key] || ''}
                  onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))}
                />
              </div>
            ))}
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-primary" onClick={saveEdit}>
                <Save size={14} /> Save Changes
              </button>
              <button className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12, background: 'var(--accent-bg)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <FlaskConical size={22} color="var(--accent)" />
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 650, color: 'var(--text-primary)', marginBottom: 4 }}>
                    {experiment.title}
                  </div>
                  <span className="badge badge-gray">{experiment.duration}</span>
                  <span className="badge badge-green" style={{ marginLeft: 8 }}>{experiment.cost_category}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div className="card">
                <div className="gap-label" style={{ marginBottom: 8 }}>Problem</div>
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{experiment.problem}</p>
              </div>
              <div className="card">
                <div className="gap-label" style={{ marginBottom: 8 }}>Suggested Action</div>
                <p style={{ fontSize: 13.5, color: 'var(--text-primary)', lineHeight: 1.7 }}>{experiment.suggested_action}</p>
              </div>
              <div className="card">
                <div className="gap-label" style={{ marginBottom: 8 }}>Why This Experiment</div>
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{experiment.reason}</p>
              </div>
              <div className="card">
                <div className="gap-label" style={{ marginBottom: 8 }}>Comparison Method</div>
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{experiment.comparison_method}</p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div className="card">
                <div className="gap-label" style={{ marginBottom: 10 }}>What to Measure</div>
                <ul className="step-list">
                  {(experiment.measurements || []).map((m, i) => (
                    <li key={i} className="step-item"><div className="step-dot" />{m}</li>
                  ))}
                </ul>
              </div>
              <div className="card">
                <div className="gap-label" style={{ marginBottom: 10 }}>Success Indicators</div>
                <ul className="step-list">
                  {(experiment.success_indicators || []).map((s, i) => (
                    <li key={i} className="step-item"><div className="step-dot" style={{ background: 'var(--accent)' }} />{s}</li>
                  ))}
                </ul>
              </div>
              <div className="card">
                <div className="gap-label" style={{ marginBottom: 10 }}>Limitations</div>
                <ul className="step-list">
                  {(experiment.limitations || []).map((l, i) => (
                    <li key={i} className="step-item"><div className="step-dot" style={{ background: 'var(--warning)' }} />{l}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="notice notice-warning">
              <AlertTriangle size={14} style={{ flexShrink: 0 }} />
              <span>
                A recommendation is never automatically marked reviewed. You must review it and change the status manually.
                This experiment does not guarantee revenue growth. It is a learning exercise.
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
