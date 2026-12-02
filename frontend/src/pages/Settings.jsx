import React, { useState, useEffect } from 'react'
import {
  Mail, Shield, CheckCircle2, AlertTriangle, Key, Sparkles, RefreshCw,
  ToggleLeft, ToggleRight, ExternalLink, HelpCircle, Server, Database, Info
} from 'lucide-react'
import { api } from '../api'

export function Settings() {
  const [settings, setSettings] = useState(null)
  const [aiStatus, setAiStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [togglingDemo, setTogglingDemo] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [gmailForm, setGmailForm] = useState({
    gmail_address: '',
    app_password: '',
  })
  const [toast, setToast] = useState(null)

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  const loadData = async () => {
    setLoading(true)
    try {
      const [settingsRes, statusRes] = await Promise.all([
        api.settings.get(),
        api.status(),
      ])
      setSettings(settingsRes)
      setAiStatus(statusRes)
      setGmailForm({
        gmail_address: settingsRes.gmail_address || '',
        app_password: '',
      })
    } catch (err) {
      showToast(err.message || 'Failed to load settings', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleSaveGmail = async (e) => {
    e.preventDefault()
    if (!gmailForm.gmail_address || !gmailForm.gmail_address.includes('@')) {
      showToast('Please provide a valid Gmail address', 'error')
      return
    }
    if (!gmailForm.app_password || gmailForm.app_password.trim().length < 8) {
      showToast('Please enter your 16-character Google App Password', 'error')
      return
    }

    setSaving(true)
    try {
      const res = await api.settings.saveGmail({
        gmail_address: gmailForm.gmail_address.trim(),
        app_password: gmailForm.app_password.trim(),
      })
      showToast(res.message || 'Gmail credentials verified and saved!')
      loadData()
    } catch (err) {
      showToast(err.message || 'Failed to verify Gmail connection. Check credentials.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDisconnectGmail = async () => {
    if (!window.confirm('Disconnect Gmail integration? System will revert to transparent Demo Mode.')) return
    setSaving(true)
    try {
      await api.settings.disconnectGmail()
      showToast('Gmail disconnected. Demo mode is now active.')
      loadData()
    } catch (err) {
      showToast(err.message || 'Failed to disconnect Gmail', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleDemo = async () => {
    setTogglingDemo(true)
    try {
      const res = await api.settings.toggleDemo()
      showToast(res.message)
      setSettings(res.settings)
    } catch (err) {
      showToast(err.message || 'Failed to toggle demo mode', 'error')
    } finally {
      setTogglingDemo(false)
    }
  }

  if (loading) {
    return (
      <div className="page-container text-center py-20">
        <RefreshCw size={32} className="animate-spin text-slate-400 mx-auto mb-2" />
        <p className="text-sm text-slate-500">Loading settings...</p>
      </div>
    )
  }

  return (
    <div className="page-container" style={{ maxWidth: '920px' }}>
      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            padding: '12px 20px',
            borderRadius: '8px',
            background: toast.type === 'error' ? '#ef4444' : '#10b981',
            color: '#ffffff',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: 500,
          }}
        >
          {toast.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Settings & Integrations</h1>
        <p className="page-subtitle">
          Configure Gmail notification dispatch, Gemini AI engine, and system demo preferences.
        </p>
      </div>

      <div className="space-y-6">
        {/* Gmail Dispatch Settings */}
        <div className="card">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ background: settings?.gmail_configured ? '#d1fae5' : '#f1f5f9' }}
              >
                <Mail
                  size={20}
                  className={settings?.gmail_configured ? 'text-emerald-600' : 'text-slate-500'}
                />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 text-base">Gmail SMTP Integration</h3>
                <p className="text-xs text-slate-500">
                  Send real departmental action emails using official Google TLS SMTP (smtp.gmail.com:465)
                </p>
              </div>
            </div>

            <span
              className={`badge ${
                settings?.gmail_configured ? 'badge-emerald' : 'badge-neutral'
              }`}
            >
              {settings?.gmail_configured ? 'Connected' : 'Not Connected'}
            </span>
          </div>

          {/* Transparent Demo Mode Switch */}
          <div
            className="p-4 rounded-lg mb-6 flex items-center justify-between"
            style={{
              background: settings?.is_demo_mode ? '#fef3c7' : '#ecfdf5',
              border: `1px solid ${settings?.is_demo_mode ? '#fde68a' : '#a7f3d0'}`,
            }}
          >
            <div className="flex items-start gap-3">
              <Shield
                size={20}
                className={settings?.is_demo_mode ? 'text-amber-600 mt-0.5' : 'text-emerald-600 mt-0.5'}
              />
              <div>
                <div className="font-semibold text-sm text-slate-900">
                  {settings?.is_demo_mode ? 'Transparent Demo Mode: ACTIVE' : 'Live Real Delivery: ACTIVE'}
                </div>
                <p className="text-xs text-slate-600 mt-0.5 max-w-xl">
                  {settings?.is_demo_mode
                    ? 'In Demo Mode, emails are simulated and fully logged without sending actual emails. No Gmail setup required. Recommended for safe demonstrations.'
                    : 'Real delivery is enabled. Action emails approved by you will be sent to the actual recipient address via your configured Gmail.'}
                </p>
              </div>
            </div>

            <button
              onClick={handleToggleDemo}
              disabled={togglingDemo}
              className="btn text-xs py-1.5 px-3 flex items-center gap-1.5 font-medium ml-4 flex-shrink-0"
              style={{
                background: settings?.is_demo_mode ? '#d97706' : '#059669',
                color: '#ffffff',
              }}
            >
              {settings?.is_demo_mode ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
              {settings?.is_demo_mode ? 'Switch to Real Delivery' : 'Switch to Demo Mode'}
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSaveGmail} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Gmail Address
                </label>
                <input
                  type="email"
                  value={gmailForm.gmail_address}
                  onChange={(e) => setGmailForm({ ...gmailForm, gmail_address: e.target.value })}
                  placeholder="your.business@gmail.com"
                  className="text-input text-sm"
                  required
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Google App Password (16 characters)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-xs text-slate-500 hover:text-slate-800"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={gmailForm.app_password}
                  onChange={(e) => setGmailForm({ ...gmailForm, app_password: e.target.value })}
                  placeholder="xxxx xxxx xxxx xxxx"
                  className="text-input text-sm font-mono"
                  autoComplete="new-password"
                />
              </div>
            </div>

            {/* Google Instructions Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs text-slate-600 space-y-2">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <HelpCircle size={14} className="text-blue-500" />
                How to generate a Google App Password:
              </div>
              <ol className="list-decimal list-inside space-y-1 pl-1 text-slate-600">
                <li>Log in to your Google Account with 2-Step Verification enabled.</li>
                <li>
                  Go to{' '}
                  <a
                    href="https://myaccount.google.com/apppasswords"
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline inline-flex items-center gap-0.5"
                  >
                    Google App Passwords <ExternalLink size={10} />
                  </a>
                </li>
                <li>Type App Name (e.g. "Brand Truth Agent") and click <strong>Create</strong>.</li>
                <li>Copy the 16-character generated password and paste it into the field above.</li>
              </ol>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-between pt-2">
              <div>
                {settings?.gmail_configured && (
                  <button
                    type="button"
                    onClick={handleDisconnectGmail}
                    disabled={saving}
                    className="btn btn-ghost text-xs text-rose-600 hover:bg-rose-50"
                  >
                    Disconnect Gmail
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="btn btn-primary text-xs flex items-center gap-2"
                >
                  {saving && <RefreshCw size={14} className="animate-spin" />}
                  {settings?.gmail_configured ? 'Update Gmail Credentials' : 'Connect & Test Gmail'}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* AI Engine Settings */}
        <div className="card">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
                <Sparkles size={20} className="text-emerald-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 text-base">Gemini AI Engine</h3>
                <p className="text-xs text-slate-500">
                  Natural language processing for customer feedback analysis & automated department emails
                </p>
              </div>
            </div>

            <span
              className={`badge ${
                aiStatus?.ai_available ? 'badge-emerald' : 'badge-neutral'
              }`}
            >
              {aiStatus?.ai_available ? 'Gemini 3.1 Flash Lite Active' : 'Fallback Mode'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded p-3">
              <span className="text-slate-500 block mb-1">API Key Status</span>
              <span className="font-semibold text-emerald-700">
                {aiStatus?.api_key_configured ? 'Configured & Active' : 'Not Configured'}
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-3">
              <span className="text-slate-500 block mb-1">Active Model</span>
              <span className="font-semibold text-slate-800">
                {aiStatus?.model || 'gemini-3.1-flash-lite'}
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded p-3">
              <span className="text-slate-500 block mb-1">Fail-Safe Fallback</span>
              <span className="font-semibold text-slate-800">
                Keyword & Pattern Heuristic Engine
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-500 mt-4">
            The Gemini API key is configured in your project's local <code className="bg-slate-100 px-1 py-0.5 rounded">backend/.env</code> file. The agent operates with high throughput using Google's latest flash-lite reasoning architecture.
          </p>
        </div>

        {/* System & Architecture Info */}
        <div className="card">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-4">
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
              <Server size={20} className="text-slate-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-base">System Architecture</h3>
              <p className="text-xs text-slate-500">
                Brand Truth-to-Profit Agent • Team TRUSTHACKERS
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="flex items-start gap-2.5">
              <Database size={16} className="text-slate-400 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-800 block">Local SQLite Database</span>
                <span className="text-slate-500 font-mono text-2xs">backend/data/brand_truth.db</span>
                <p className="text-slate-500 mt-0.5">Profiles, feedbacks, truth gap reports, emails, settings</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Info size={16} className="text-slate-400 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-800 block">Local Data Privacy</span>
                <span className="text-slate-500">
                  Zero cloud database dependencies. All customer reviews and business data stay on your device.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Settings

