// ThemeBar.jsx
import { useState } from 'react'

const THEME_COLORS = {
  freshness: '#10b981',
  quality: '#3b82f6',
  delivery: '#f59e0b',
  packaging: '#8b5cf6',
  price: '#ef4444',
  service: '#06b6d4',
  cleanliness: '#84cc16',
  availability: '#f97316',
}

export function ThemeBar({ themeKey, theme, maxNegative, onClick, selected }) {
  if (!theme) return null
  const color = THEME_COLORS[themeKey] || '#94a3b8'
  const pct = maxNegative > 0 ? (theme.negative / maxNegative) * 100 : 0

  return (
    <div
      className="theme-bar"
      onClick={() => onClick && onClick(themeKey)}
      style={{
        background: selected ? 'rgba(255,255,255,0.03)' : 'transparent',
        padding: '12px 8px',
        borderRadius: '6px',
        cursor: 'pointer',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div className="theme-name" style={{ color: selected ? 'var(--text-primary)' : undefined }}>
        {theme.label}
      </div>
      <div className="theme-bar-track">
        <div
          className="theme-bar-fill"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      <div className="theme-bar-count" style={{ color: theme.negative > 0 ? color : undefined }}>
        {theme.negative}
      </div>
    </div>
  )
}

export function TrustLeakMap({ themes, trialThemes, selectedTheme, onSelect }) {
  const allThemes = themes || {}
  const maxNegative = Math.max(1, ...Object.values(allThemes).map(t => t.negative))

  const selected = selectedTheme && allThemes[selectedTheme]

  return (
    <div>
      {Object.entries(allThemes).map(([key, theme]) => (
        <ThemeBar
          key={key}
          themeKey={key}
          theme={theme}
          maxNegative={maxNegative}
          onClick={onSelect}
          selected={selectedTheme === key}
        />
      ))}

      {selected && selected.negative_excerpts?.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div className="gap-label" style={{ marginBottom: 8 }}>
            Evidence for: {selected.label}
          </div>
          {selected.negative_excerpts.slice(0, 4).map((m, i) => (
            <div key={i} className="excerpt-block">
              {m.date && <div className="excerpt-date">{m.date}</div>}
              "{m.text}"
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
