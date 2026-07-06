import { stageInfo, buildStepper } from '../lib/workflow.js'

const STAGE_BADGE = {
  draft:           ['b-gray', 'Draft'],
  dept_review:     ['b-amber', 'Dept Chair Review'],
  college_review:  ['b-amber', 'College Dean Review'],
  ovcaa_review:    ['b-amber', 'OVCAA Review'],
  capp_evaluation: ['b-blue', 'CAPP Evaluation'],
  apc_review:      ['b-blue', 'APC / USAPP Review'],
  bor_approval:    ['b-maroon', 'For BOR Approval'],
  approved:        ['b-green', 'Approved'],
  rejected:        ['b-red', 'Rejected'],
  returned:        ['b-red', 'Returned'],
}

const STAGE_ICON = {
  draft: '📝',
  dept_review: '🏛',
  college_review: '🏫',
  ovcaa_review: '🗂',
  capp_evaluation: '🧮',
  apc_review: '📊',
  bor_approval: '🏆',
  approved: '🎓',
}

export function StageBadge({ stage }) {
  const [cls, label] = STAGE_BADGE[stage] || ['b-gray', stageInfo(stage).label]
  return <span className={`badge ${cls}`}><span className="dot" />{label}</span>
}

export function Badge({ tone = 'gray', children }) {
  return <span className={`badge b-${tone}`}>{children}</span>
}

export function Stepper({ stage }) {
  const steps = buildStepper(stage)
  return (
    <div className="stepper">
      {steps.map((s, i) => {
        // the terminal "Approved" stage is a completed state, not an in-progress one
        const done = s.state === 'done' || (s.state === 'current' && s.key === 'approved')
        return (
          <div key={s.key} className={`step ${done ? 'done' : s.state}`} title={s.label}>
            <div className="num" aria-hidden="true">{done ? '✓' : (STAGE_ICON[s.key] || i + 1)}</div>
            <div className="stxt">{s.short}<small>{done ? 'Completed' : s.state === 'current' ? 'In progress' : 'Pending'}</small></div>
            {i < steps.length - 1 && <div className="bar" />}
          </div>
        )
      })}
    </div>
  )
}

export function Empty({ icon = '📭', title, children }) {
  return (
    <div className="empty">
      <div className="big" aria-hidden="true">{icon}</div>
      <h3>{title}</h3>
      {children && <p className="muted">{children}</p>}
    </div>
  )
}

export function Stat({ label, value, icon, accent, tone }) {
  return (
    <div className={`stat ${accent ? 'accent' : ''}`}>
      {icon && <div className={`ico ${tone ? 't-' + tone : ''}`} aria-hidden="true">{icon}</div>}
      <div className="lbl">{label}</div>
      <div className="val">{value}</div>
    </div>
  )
}

// Horizontal progress bar. value/max, tone: green|gold|maroon|amber
export function Progress({ value, max = 100, tone = 'maroon', label }) {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0))
  return (
    <div className="progress-wrap" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label || 'progress'}>
      <div className={`progress p-${tone}`}><div className="fill" style={{ width: pct + '%' }} /></div>
      {label && <div className="progress-lbl">{label}</div>}
    </div>
  )
}

// User avatar: uploaded photo if present, otherwise gold initials disc.
export function Avatar({ user, size = 38 }) {
  const initials = (user?.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
  const style = { width: size, height: size, fontSize: size * 0.38 }
  return user?.avatar
    ? <img className="avatar" src={user.avatar} alt={`${user.name} profile photo`} style={style} />
    : <span className="avatar avatar-fallback" style={style} aria-hidden="true">{initials}</span>
}
