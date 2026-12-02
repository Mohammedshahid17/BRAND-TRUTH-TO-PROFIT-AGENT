// BrandProfile.jsx – Dedicated Brand Profile Management Page
import { useState, useEffect } from 'react'
import {
  Building2,
  Plus,
  Edit2,
  Trash2,
  Save,
  CheckCircle,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Download,
} from 'lucide-react'
import { api } from '../api'

export function BrandProfile({ onNavigate, onSelectProfileForFeedback }) {
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [successMsg, setSuccessMsg] = useState(null)

  // Form State
  const [isEditing, setIsEditing] = useState(false)
  const [activeProfileId, setActiveProfileId] = useState(null)
  const [form, setForm] = useState({
    name: '',
    promise: '',
    description: '',
    product_or_service: '',
    target_audience: '',
    industry: '',
  })

  useEffect(() => {
    loadProfiles()
  }, [])

  async function loadProfiles() {
    setLoading(true)
    try {
      const data = await api.profiles.list()
      setProfiles(data.profiles || [])
      if (data.profiles?.length > 0 && !activeProfileId) {
        selectProfile(data.profiles[0])
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function selectProfile(p) {
    setActiveProfileId(p.id)
    setForm({
      name: p.name || '',
      promise: p.promise || '',
      description: p.description || '',
      product_or_service: p.product_or_service || '',
      target_audience: p.target_audience || '',
      industry: p.industry || '',
    })
    setIsEditing(false)
    setError(null)
  }

  function startNewProfile() {
    setActiveProfileId(null)
    setForm({
      name: '',
      promise: '',
      description: '',
      product_or_service: '',
      target_audience: '',
      industry: '',
    })
    setIsEditing(true)
    setError(null)
  }

  function loadSampleBakery() {
    setForm({
      name: 'Sunrise Bakery',
      promise: 'Fresh bread baked every morning.',
      description: 'Artisanal neighborhood bakery specializing in organic sourdough, baguettes, and fresh morning pastries.',
      product_or_service: 'Fresh Sourdough Bread, Croissants, and Baguettes',
      target_audience: 'Neighborhood families, morning commuters, and artisan bread lovers',
      industry: 'Food & Beverage / Bakery',
    })
    setIsEditing(true)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim()) {
      setError('Brand Name is required.')
      return
    }
    if (!form.promise.trim()) {
      setError('Brand Promise is required.')
      return
    }

    setError(null)
    try {
      if (activeProfileId) {
        // Update existing
        const res = await api.profiles.update(activeProfileId, form)
        setSuccessMsg(`Brand profile "${form.name}" updated successfully.`)
        await loadProfiles()
        setIsEditing(false)
      } else {
        // Create new
        const res = await api.profiles.create(form)
        setSuccessMsg(`Brand profile "${form.name}" created successfully.`)
        await loadProfiles()
        if (res.profile) selectProfile(res.profile)
      }
      setTimeout(() => setSuccessMsg(null), 3500)
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDelete(id, name) {
    if (!confirm(`Are you sure you want to delete the profile "${name}"?`)) return
    try {
      await api.profiles.delete(id)
      setSuccessMsg(`Profile "${name}" deleted.`)
      await loadProfiles()
      setTimeout(() => setSuccessMsg(null), 3000)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div className="page-title">Brand Profile Management</div>
            <div className="page-subtitle">
              Define the official brand claims, customer promises, and market positioning.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-secondary btn-sm" onClick={loadSampleBakery}>
              <Download size={14} /> Preload Sunrise Bakery
            </button>
            <button className="btn btn-primary btn-sm" onClick={startNewProfile}>
              <Plus size={14} /> New Brand Profile
            </button>
          </div>
        </div>
      </div>

      <div className="page-body">
        {/* Notice explaining data ownership */}
        <div className="notice notice-info" style={{ marginBottom: 20 }}>
          <Sparkles size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Brand Data Ownership:</strong> Information entered on this page represents what the brand promises and communicates to customers.
            Saved profiles are persisted and automatically retrieved on the <strong>Consumer Feedback</strong> page, so you never have to re-enter brand details.
          </span>
        </div>

        {error && <div className="error-box">{error}</div>}
        {successMsg && (
          <div className="notice notice-success" style={{ marginBottom: 18 }}>
            <CheckCircle size={15} style={{ flexShrink: 0 }} />
            <span>{successMsg}</span>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: 24 }}>
          {/* Left Column: Saved Profiles List */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">Saved Brand Profiles ({profiles.length})</div>
            </div>

            {loading ? (
              <div className="loading-row"><span className="spinner" /> Loading profiles...</div>
            ) : profiles.length === 0 ? (
              <div className="empty-state" style={{ padding: '30px 10px' }}>
                <Building2 size={32} />
                <h3>No brand profiles yet</h3>
                <p>Click "New Brand Profile" or preload the sample bakery to get started.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {profiles.map((p) => {
                  const isSelected = p.id === activeProfileId
                  return (
                    <div
                      key={p.id}
                      style={{
                        padding: '14px',
                        borderRadius: 'var(--radius-md)',
                        border: `1.5px solid ${isSelected ? 'var(--emerald-green)' : 'var(--cool-gray)'}`,
                        backgroundColor: isSelected ? 'var(--emerald-light)' : 'var(--white)',
                        cursor: 'pointer',
                        transition: 'all 150ms ease',
                      }}
                      onClick={() => selectProfile(p)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: isSelected ? 'var(--emerald-hover)' : 'var(--text-main)' }}>
                          {p.name}
                        </span>
                        {isSelected && (
                          <span className="badge badge-green">Active</span>
                        )}
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--muted-slate)', marginTop: 4, fontStyle: 'italic' }}>
                        "{p.promise}"
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, paddingTop: 8, borderTop: '1px solid rgba(0,0,0,0.06)' }}>
                        <span style={{ fontSize: 11, color: '#94A3B8' }}>
                          {p.industry || 'No industry set'}
                        </span>
                        <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '3px 6px' }}
                            onClick={() => {
                              selectProfile(p)
                              setIsEditing(true)
                            }}
                            title="Edit Profile"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '3px 6px', color: 'var(--danger-color)' }}
                            onClick={() => handleDelete(p.id, p.name)}
                            title="Delete Profile"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Right Column: Profile Form / Details View */}
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                {activeProfileId
                  ? (isEditing ? `Edit Profile: ${form.name}` : `Brand Profile: ${form.name}`)
                  : 'Create New Brand Profile'}
              </div>
              {activeProfileId && !isEditing && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => setIsEditing(true)}>
                    <Edit2 size={13} /> Edit
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      if (onSelectProfileForFeedback) onSelectProfileForFeedback(activeProfileId)
                      onNavigate('consumer-feedback')
                    }}
                  >
                    Analyze Feedback For This Brand <ArrowRight size={13} />
                  </button>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Brand Name *</label>
                  <input
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Sunrise Bakery"
                    disabled={!isEditing && Boolean(activeProfileId)}
                  />
                  <div className="form-hint">Official trade or company name.</div>
                </div>

                <div className="form-group">
                  <label className="form-label">Industry / Sector</label>
                  <input
                    className="form-input"
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    placeholder="e.g. Food & Beverage / Artisan Bakery"
                    disabled={!isEditing && Boolean(activeProfileId)}
                  />
                  <div className="form-hint">Industry category helps contextualize AI benchmarks.</div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Brand Promise *</label>
                <input
                  className="form-input"
                  style={{ fontWeight: 600, color: 'var(--emerald-hover)' }}
                  value={form.promise}
                  onChange={(e) => setForm({ ...form, promise: e.target.value })}
                  placeholder="e.g. Fresh bread baked every morning."
                  disabled={!isEditing && Boolean(activeProfileId)}
                />
                <div className="form-hint">
                  The primary commitment or value proposition your brand promises its customers.
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Product or Service Overview</label>
                <input
                  className="form-input"
                  value={form.product_or_service}
                  onChange={(e) => setForm({ ...form, product_or_service: e.target.value })}
                  placeholder="e.g. Fresh Sourdough Bread, Croissants, Baguettes"
                  disabled={!isEditing && Boolean(activeProfileId)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Target Audience</label>
                <input
                  className="form-input"
                  value={form.target_audience}
                  onChange={(e) => setForm({ ...form, target_audience: e.target.value })}
                  placeholder="e.g. Local neighborhood residents, morning commuters, artisan food lovers"
                  disabled={!isEditing && Boolean(activeProfileId)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Brand Description & Background</label>
                <textarea
                  className="form-textarea"
                  style={{ minHeight: 90 }}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the company heritage, mission, and standard customer operating procedures..."
                  disabled={!isEditing && Boolean(activeProfileId)}
                />
              </div>

              {(isEditing || !activeProfileId) && (
                <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                  <button type="submit" className="btn btn-primary">
                    <Save size={14} /> {activeProfileId ? 'Update Brand Profile' : 'Save Brand Profile'}
                  </button>
                  {activeProfileId && (
                    <button type="button" className="btn btn-secondary" onClick={() => setIsEditing(false)}>
                      Cancel
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
