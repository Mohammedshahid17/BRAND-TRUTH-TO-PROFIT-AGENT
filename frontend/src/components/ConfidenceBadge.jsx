// ConfidenceBadge.jsx
export function ConfidenceBadge({ level }) {
  const cls = {
    HIGHER: 'confidence-higher',
    MEDIUM: 'confidence-medium',
    LOW: 'confidence-low',
  }[level] || 'confidence-low'

  return (
    <span className={`badge ${cls}`}>
      {level} CONFIDENCE
    </span>
  )
}
