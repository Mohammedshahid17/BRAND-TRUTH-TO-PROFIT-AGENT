// api.js – All HTTP requests to the FastAPI backend

const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || `HTTP ${res.status}`)
  }
  return res.json()
}

export const api = {
  status: () => request('/status'),
  sample: () => request('/sample'),

  // Dashboard Stats
  dashboard: {
    stats: () => request('/dashboard-stats'),
  },

  // Brand Profiles
  profiles: {
    list: () => request('/brand-profiles'),
    get: (id) => request(`/brand-profiles/${id}`),
    create: (data) => request('/brand-profiles', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => request(`/brand-profiles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id) => request(`/brand-profiles/${id}`, { method: 'DELETE' }),
  },

  // Consumer Feedback & Truth Gap Analysis
  feedback: {
    uploadFile: async (file) => {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch(`${BASE}/feedback/upload`, {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(err.detail || `Upload failed (HTTP ${res.status})`)
      }
      return res.json()
    },
    analyse: (payload) =>
      request('/analyse-feedback', { method: 'POST', body: JSON.stringify(payload) }),
  },

  // Truth Gap Reports
  reports: {
    list: () => request('/reports'),
    get: (id) => request(`/reports/${id}`),
    delete: (id) => request(`/reports/${id}`, { method: 'DELETE' }),
    generateEmails: (reportId) =>
      request(`/reports/${reportId}/generate-emails`, { method: 'POST' }),
  },

  // AI Action Emails
  emails: {
    list: (reportId) => request(`/action-emails${reportId ? `?report_id=${reportId}` : ''}`),
    get: (id) => request(`/action-emails/${id}`),
    update: (id, data) => request(`/action-emails/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    approveAll: (reportId) =>
      request('/action-emails/approve-all', { method: 'POST', body: JSON.stringify({ report_id: reportId }) }),
    send: (id) => request(`/action-emails/${id}/send`, { method: 'POST' }),
    sendApproved: (reportId) =>
      request('/action-emails/send-approved', { method: 'POST', body: JSON.stringify({ report_id: reportId }) }),
    delete: (id) => request(`/action-emails/${id}`, { method: 'DELETE' }),
  },

  // Settings & Gmail
  settings: {
    get: () => request('/settings'),
    saveGmail: (data) => request('/settings/gmail', { method: 'POST', body: JSON.stringify(data) }),
    disconnectGmail: () => request('/settings/disconnect-gmail', { method: 'POST' }),
    toggleDemo: () => request('/settings/toggle-demo', { method: 'POST' }),
  },

  // Legacy Endpoints (Preserved for compatibility)
  analyse: (payload) =>
    request('/analyse', { method: 'POST', body: JSON.stringify(payload) }),

  history: {
    list: () => request('/history'),
    get: (id) => request(`/history/${id}`),
    save: (data) => request('/history', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/history/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id) => request(`/history/${id}`, { method: 'DELETE' }),
  },
}
