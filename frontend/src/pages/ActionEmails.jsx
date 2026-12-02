import React, { useState, useEffect } from 'react'
import {
  Mail, Send, CheckCircle2, Clock, AlertTriangle, Edit3, Trash2,
  Eye, EyeOff, RefreshCw, CheckCheck, ShieldAlert, Sparkles, User, Building,
  ArrowRight, ExternalLink
} from 'lucide-react'
import { api } from '../api'

export function ActionEmails({ navigate, onNavigate, initialReportId }) {
  const doNavigate = onNavigate || navigate

  const [emails, setEmails] = useState([])
  const [reports, setReports] = useState([])
  const [selectedReportId, setSelectedReportId] = useState(initialReportId || '')
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [editingEmailId, setEditingEmailId] = useState(null)
  const [previewEmailId, setPreviewEmailId] = useState(null)
  const [editForm, setEditForm] = useState({ recipient_email: '', subject: '', body: '' })
  const [toast, setToast] = useState(null)

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  const loadData = async (reportId = selectedReportId) => {
    setLoading(true)
    try {
      const [emailList, reportList, settingsData] = await Promise.all([
        api.emails.list(reportId || null),
        api.reports.list(),
        api.settings.get(),
      ])
      setEmails(Array.isArray(emailList) ? emailList : (emailList.emails || []))
      setReports(Array.isArray(reportList) ? reportList : (reportList.reports || []))
      setSettings(settingsData)
    } catch (err) {
      showToast(err.message || 'Failed to load action emails', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(selectedReportId)
  }, [selectedReportId])

  const handleStartEdit = (em) => {
    setEditingEmailId(em.id)
    setEditForm({
      recipient_email: em.recipient_email || '',
      subject: em.subject || '',
      body: em.body || '',
    })
  }

  const handleSaveEdit = async (id) => {
    try {
      const res = await api.emails.update(id, {
        recipient_email: editForm.recipient_email,
        subject: editForm.subject,
        body: editForm.body,
        status: 'Edited',
      })
      const updated = res.email || res
      setEmails(prev => prev.map(e => e.id === id ? updated : e))
      setEditingEmailId(null)
      showToast('Email content updated successfully')
    } catch (err) {
      showToast(err.message || 'Failed to save edits', 'error')
    }
  }

  const handleApprove = async (id) => {
    try {
      const res = await api.emails.update(id, { status: 'Approved' })
      const updated = res.email || res
      setEmails(prev => prev.map(e => e.id === id ? updated : e))
      showToast('Email approved for dispatch')
    } catch (err) {
      showToast(err.message || 'Failed to approve email', 'error')
    }
  }

  const handleApproveAll = async () => {
    setActionLoading(true)
    try {
      const res = await api.emails.approveAll(selectedReportId || null)
      showToast(`Successfully approved ${res.approved_count ?? res.count ?? 0} email(s)`)
      loadData(selectedReportId)
    } catch (err) {
      showToast(err.message || 'Failed to approve all', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleSendSingle = async (id) => {
    setActionLoading(true)
    try {
      const res = await api.emails.send(id)
      showToast(res.message || 'Email sent successfully')
      loadData(selectedReportId)
    } catch (err) {
      showToast(err.message || 'Failed to send email', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleSendApproved = async () => {
    setActionLoading(true)
    try {
      const res = await api.emails.sendApproved(selectedReportId || null)
      showToast(res.message || `Dispatched approved emails`)
      loadData(selectedReportId)
    } catch (err) {
      showToast(err.message || 'Failed to send approved emails', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this email draft?')) return
    try {
      await api.emails.delete(id)
      setEmails(prev => prev.filter(e => e.id !== id))
      showToast('Email deleted')
    } catch (err) {
      showToast(err.message || 'Failed to delete email', 'error')
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Approved':
        return <span className="badge badge-emerald"><CheckCircle2 size={12} className="inline mr-1" /> Approved</span>
      case 'Sent':
        return <span className="badge badge-emerald" style={{ background: '#059669', color: '#fff' }}><CheckCheck size={12} className="inline mr-1" /> Sent</span>
      case 'Failed':
        return <span className="badge badge-critical"><AlertTriangle size={12} className="inline mr-1" /> Failed</span>
      case 'Edited':
        return <span className="badge badge-info"><Edit3 size={12} className="inline mr-1" /> Edited</span>
      case 'Sending':
        return <span className="badge badge-warning"><RefreshCw size={12} className="inline mr-1 animate-spin" /> Sending</span>
      default:
        return <span className="badge badge-neutral"><Clock size={12} className="inline mr-1" /> Generated</span>
    }
  }

  const approvedCount = emails.filter(e => e.status === 'Approved').length
  const pendingCount = emails.filter(e => e.status === 'Generated' || e.status === 'Edited').length
  const sentCount = emails.filter(e => e.status === 'Sent').length

  return (
    <div className="page-container">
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
      <div className="page-header flex justify-between items-start">
        <div>
          <h1 className="page-title">AI Action Emails</h1>
          <p className="page-subtitle">
            Autonomous departmental action alerts generated from Truth Gap investigations. Review, edit, approve and dispatch.
          </p>
        </div>

        <div className="flex gap-2">
          {pendingCount > 0 && (
            <button
              onClick={handleApproveAll}
              disabled={actionLoading}
              className="btn btn-secondary text-sm"
              title="Approve all generated/edited drafts"
            >
              <CheckCheck size={16} /> Approve All ({pendingCount})
            </button>
          )}

          {approvedCount > 0 && (
            <button
              onClick={handleSendApproved}
              disabled={actionLoading}
              className="btn btn-primary text-sm"
              title="Dispatch all approved emails"
            >
              <Send size={16} /> Send Approved ({approvedCount})
            </button>
          )}
        </div>
      </div>

      {/* Mode / Gmail Banner */}
      {settings && (
        <div
          className={`card mb-6 ${settings.is_demo_mode ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}
          style={{
            borderLeft: `4px solid ${settings.is_demo_mode ? '#f59e0b' : '#10b981'}`,
            padding: '14px 20px',
          }}
        >
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              {settings.is_demo_mode ? (
                <ShieldAlert size={20} className="text-amber-600 flex-shrink-0" />
              ) : (
                <Mail size={20} className="text-emerald-600 flex-shrink-0" />
              )}
              <div>
                <p className="font-semibold text-sm" style={{ color: settings.is_demo_mode ? '#92400e' : '#065f46' }}>
                  {settings.is_demo_mode ? 'Transparent Demo Mode Active' : `Gmail Connected: ${settings.gmail_address}`}
                </p>
                <p className="text-xs text-slate-600">
                  {settings.is_demo_mode
                    ? 'Emails are securely simulated and logged in the system without connecting real SMTP credentials. Safe for testing.'
                    : 'Real SMTP delivery enabled via Google TLS. Approved emails will be dispatched to actual inboxes.'}
                </p>
              </div>
            </div>

            <button
              onClick={() => doNavigate('settings')}
              className="btn btn-ghost text-xs text-slate-700 flex items-center gap-1"
            >
              Configure in Settings <ExternalLink size={12} />
            </button>
          </div>
        </div>
      )}

      {/* Filter and Overview Bar */}
      <div className="card mb-6 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
              Filter by Report:
            </label>
            <select
              value={selectedReportId}
              onChange={(e) => setSelectedReportId(e.target.value)}
              className="select-input text-sm py-1.5 px-3"
              style={{ minWidth: '240px' }}
            >
              <option value="">All Reports ({emails.length} emails)</option>
              {reports.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.brand_name} - {r.gap_category || 'Investigation'} ({new Date(r.created_at).toLocaleDateString()})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <span>Total: <strong>{emails.length}</strong></span>
            <span className="text-slate-400">|</span>
            <span className="text-emerald-700">Approved: <strong>{approvedCount}</strong></span>
            <span className="text-slate-400">|</span>
            <span className="text-blue-700">Pending: <strong>{pendingCount}</strong></span>
            <span className="text-slate-400">|</span>
            <span className="text-green-800">Sent: <strong>{sentCount}</strong></span>
          </div>
        </div>
      </div>

      {/* Main List */}
      {loading ? (
        <div className="card text-center py-12">
          <RefreshCw size={28} className="animate-spin text-slate-400 mx-auto mb-2" />
          <p className="text-sm text-slate-500">Loading action emails...</p>
        </div>
      ) : emails.length === 0 ? (
        <div className="card text-center py-16">
          <Mail size={42} className="text-slate-300 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-800 text-lg mb-1">No Action Emails Generated Yet</h3>
          <p className="text-slate-500 text-sm max-w-md mx-auto mb-6">
            Action emails are automatically generated when you investigate consumer feedback and analyze Truth Gaps.
          </p>
          <div className="flex justify-center gap-3">
            <button onClick={() => doNavigate('consumer-feedback')} className="btn btn-primary text-sm">
              <Sparkles size={16} /> Run Feedback Investigation
            </button>
            <button onClick={() => doNavigate('truth-gap-reports')} className="btn btn-secondary text-sm">
              View Existing Reports
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {emails.map((em) => {
            const isEditing = editingEmailId === em.id
            const isPreviewing = previewEmailId === em.id

            return (
              <div
                key={em.id}
                className="card border transition-all"
                style={{
                  borderLeft: `4px solid ${
                    em.status === 'Sent'
                      ? '#10b981'
                      : em.status === 'Approved'
                      ? '#3b82f6'
                      : em.status === 'Failed'
                      ? '#ef4444'
                      : '#cbd5e1'
                  }`,
                }}
              >
                {/* Email Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-800 rounded font-semibold text-xs flex items-center gap-1.5">
                      <Building size={12} className="text-slate-500" />
                      {em.department || em.target_department || 'General Operations'}
                    </span>
                    {getStatusBadge(em.status)}
                    {em.sent_at && (
                      <span className="text-xs text-slate-400">
                        Dispatched {new Date(em.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPreviewEmailId(isPreviewing ? null : em.id)}
                      className="btn btn-ghost text-xs py-1 px-2 text-slate-600"
                      title={isPreviewing ? 'Collapse preview' : 'View formatted preview'}
                    >
                      {isPreviewing ? <EyeOff size={14} /> : <Eye size={14} />} {isPreviewing ? 'Raw' : 'Preview'}
                    </button>

                    {!isEditing && em.status !== 'Sent' && (
                      <button
                        onClick={() => handleStartEdit(em)}
                        className="btn btn-ghost text-xs py-1 px-2 text-slate-600"
                        title="Edit email content"
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                    )}

                    {em.status !== 'Approved' && em.status !== 'Sent' && (
                      <button
                        onClick={() => handleApprove(em.id)}
                        className="btn btn-secondary text-xs py-1 px-3"
                        title="Approve for dispatch"
                      >
                        <CheckCircle2 size={14} /> Approve
                      </button>
                    )}

                    {em.status !== 'Sent' && (
                      <button
                        onClick={() => handleSendSingle(em.id)}
                        disabled={actionLoading}
                        className="btn btn-primary text-xs py-1 px-3"
                        title="Dispatch email now"
                      >
                        <Send size={14} /> Send
                      </button>
                    )}

                    <button
                      onClick={() => handleDelete(em.id)}
                      className="btn btn-ghost text-xs py-1 px-2 text-rose-500 hover:text-rose-700"
                      title="Delete email draft"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Edit Form or Display */}
                {isEditing ? (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Recipient Email
                        </label>
                        <input
                          type="email"
                          value={editForm.recipient_email}
                          onChange={(e) => setEditForm({ ...editForm, recipient_email: e.target.value })}
                          className="text-input text-sm"
                          placeholder="department.lead@company.com"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-600 block mb-1">
                          Subject Line
                        </label>
                        <input
                          type="text"
                          value={editForm.subject}
                          onChange={(e) => setEditForm({ ...editForm, subject: e.target.value })}
                          className="text-input text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-600 block mb-1">
                        Email Body
                      </label>
                      <textarea
                        rows={8}
                        value={editForm.body}
                        onChange={(e) => setEditForm({ ...editForm, body: e.target.value })}
                        className="textarea-input font-mono text-xs"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        onClick={() => setEditingEmailId(null)}
                        className="btn btn-secondary text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSaveEdit(em.id)}
                        className="btn btn-primary text-xs"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {/* Recipient & Subject Summary */}
                    <div className="text-xs space-y-1 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-500 w-16">To:</span>
                        <span className="font-mono text-slate-800 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                          {em.recipient_email || 'Not specified (will prompt before dispatch)'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-500 w-16">Subject:</span>
                        <span className="font-semibold text-slate-900">{em.subject}</span>
                      </div>
                    </div>

                    {/* Formatted Preview vs Body Text */}
                    {isPreviewing ? (
                      <div
                        className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs font-sans space-y-3"
                        style={{ lineHeight: 1.6 }}
                      >
                        <div className="border-b border-slate-200 pb-2 mb-2 font-semibold text-slate-700">
                          Email Preview (as recipient will see it):
                        </div>
                        <div className="whitespace-pre-wrap text-slate-800">{em.body}</div>
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-slate-200 rounded p-3 text-xs font-mono whitespace-pre-wrap text-slate-700 max-h-48 overflow-y-auto">
                        {em.body}
                      </div>
                    )}

                    {/* Result / Error Log */}
                    {(em.error_message || em.result_message) && (
                      <div className={`mt-3 text-xs p-2.5 rounded border flex items-center gap-2 ${
                        em.status === 'Failed'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        <Clock size={12} className="text-slate-400" />
                        <span><strong>Delivery Log:</strong> {em.error_message || em.result_message}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default ActionEmails

