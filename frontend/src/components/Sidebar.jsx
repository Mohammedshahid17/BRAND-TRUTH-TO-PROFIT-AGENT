// Sidebar.jsx – Professional SaaS Navigation Sidebar (Deep Navy #101828)
import {
  LayoutDashboard,
  Building2,
  MessageSquareQuote,
  FileSpreadsheet,
  Mail,
  Settings,
  ShieldCheck,
} from 'lucide-react'

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'brand-profile', label: 'Brand Profile', icon: Building2 },
  { key: 'consumer-feedback', label: 'Consumer Feedback', icon: MessageSquareQuote },
  { key: 'truth-gap-reports', label: 'Truth Gap Reports', icon: FileSpreadsheet },
  { key: 'ai-action-emails', label: 'AI Action Emails', icon: Mail },
  { key: 'settings', label: 'Settings', icon: Settings },
]

export function Sidebar({ currentPage, onNavigate, aiAvailable, gmailConfig }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-team">
          <ShieldCheck size={14} />
          <span>TRUSTHACKERS</span>
        </div>
        <div className="sidebar-app-name">Brand Truth-to-Profit</div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-label">Core Platform</div>
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
          <div
            key={key}
            className={`nav-item ${currentPage === key ? 'active' : ''}`}
            onClick={() => onNavigate(key)}
          >
            <Icon size={16} />
            <span>{label}</span>
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="ai-status-badge" style={{ marginBottom: 8 }}>
          <span className={`status-dot ${aiAvailable ? 'online' : 'offline'}`} />
          <span style={{ fontWeight: 500 }}>
            {aiAvailable ? 'Gemini 3.1 Flash Active' : 'Keyword Fallback Active'}
          </span>
        </div>

        <div className="ai-status-badge">
          <span className={`status-dot ${gmailConfig?.configured ? 'online' : 'offline'}`} />
          <span style={{ fontWeight: 500 }}>
            {gmailConfig?.configured ? 'Gmail Connected' : 'Gmail Demo Mode'}
          </span>
        </div>
      </div>
    </aside>
  )
}
