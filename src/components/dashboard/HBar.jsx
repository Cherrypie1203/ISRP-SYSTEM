// Horizontal bar for the analytics cards; width is relative to the largest value.
export default function HBar({ label, value, max, tone = 'maroon' }) {
  const pct = max > 0 ? Math.max(4, (value / max) * 100) : 0
  return (
    <div className="hbar-row" title={`${label}: ${value}`}>
      <span className="lbl">{label}</span>
      <span className="track"><span className={`fill f-${tone}`} style={{ width: pct + '%' }} /></span>
      <span className="n">{value}</span>
    </div>
  )
}
