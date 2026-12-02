// App.jsx – Root application shell with 6-page SaaS routing & state
import { useState, useEffect } from 'react'
import { Sidebar } from './components/Sidebar'
import { Dashboard } from './pages/Dashboard'
import { BrandProfile } from './pages/BrandProfile'
import { ConsumerFeedback } from './pages/ConsumerFeedback'
import { TruthGapReports } from './pages/TruthGapReports'
import { ActionEmails } from './pages/ActionEmails'
import { Settings } from './pages/Settings'
import { api } from './api'

// Canonical route alias map
const ROUTE_MAP = {
  overview: 'dashboard',
  dashboard: 'dashboard',
  'brand-profile': 'brand-profile',
  profiles: 'brand-profile',
  'consumer-feedback': 'consumer-feedback',
  investigate: 'consumer-feedback',
  feedback: 'consumer-feedback',
  'truth-gap-reports': 'truth-gap-reports',
  reports: 'truth-gap-reports',
  'ai-action-emails': 'ai-action-emails',
  emails: 'ai-action-emails',
  'action-emails': 'ai-action-emails',
  settings: 'settings',
}

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [selectedProfileId, setSelectedProfileId] = useState(null)
  const [selectedReportId, setSelectedReportId] = useState(null)
  const [aiAvailable, setAiAvailable] = useState(false)
  const [gmailConfig, setGmailConfig] = useState({ configured: false, demo: true })

  // Refresh system status (AI engine & Gmail SMTP / Demo)
  const refreshSystemStatus = async () => {
    try {
      const [statusRes, settingsRes] = await Promise.all([
        api.status().catch(() => null),
        api.settings.get().catch(() => null),
      ])

      if (statusRes) {
        setAiAvailable(statusRes.ai_available || false)
      }
      if (settingsRes) {
        setGmailConfig({
          configured: settingsRes.gmail_configured || false,
          demo: settingsRes.is_demo_mode || false,
          address: settingsRes.gmail_address || null,
        })
      }
    } catch (err) {
      console.warn('System status check:', err)
    }
  }

  useEffect(() => {
    refreshSystemStatus()
  }, [])

  // Universal Navigation Handler
  const handleNavigate = (targetPage, options = {}) => {
    const canonical = ROUTE_MAP[targetPage] || targetPage

    if (options.profileId !== undefined) {
      setSelectedProfileId(options.profileId)
    }
    if (options.reportId !== undefined) {
      setSelectedReportId(options.reportId)
    }

    setPage(canonical)
    window.scrollTo({ top: 0, behavior: 'smooth' })

    // Refresh status if visiting or leaving settings
    if (canonical === 'settings' || page === 'settings') {
      refreshSystemStatus()
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        currentPage={page}
        onNavigate={handleNavigate}
        aiAvailable={aiAvailable}
        gmailConfig={gmailConfig}
      />

      <main className="main-content">
        {page === 'dashboard' && (
          <Dashboard
            onNavigate={handleNavigate}
            onSelectReport={(reportId) => handleNavigate('truth-gap-reports', { reportId })}
          />
        )}

        {page === 'brand-profile' && (
          <BrandProfile
            onNavigate={handleNavigate}
            onSelectProfileForFeedback={(profileId) =>
              handleNavigate('consumer-feedback', { profileId })
            }
          />
        )}

        {page === 'consumer-feedback' && (
          <ConsumerFeedback
            initialProfileId={selectedProfileId}
            onNavigate={handleNavigate}
            onAnalysisSuccess={(reportId) =>
              handleNavigate('truth-gap-reports', { reportId })
            }
          />
        )}

        {page === 'truth-gap-reports' && (
          <TruthGapReports
            selectedReportId={selectedReportId}
            onNavigate={handleNavigate}
            onTriggerEmailGeneration={(reportId) =>
              handleNavigate('ai-action-emails', { reportId })
            }
          />
        )}

        {page === 'ai-action-emails' && (
          <ActionEmails
            onNavigate={handleNavigate}
            initialReportId={selectedReportId}
          />
        )}

        {page === 'settings' && (
          <Settings />
        )}
      </main>
    </div>
  )
}
