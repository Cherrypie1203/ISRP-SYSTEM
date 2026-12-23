import { stageInfo, buildStepper } from '../lib/workflow.js'
import { EditIcon, LandmarkIcon, BuildingIcon, ClipboardIcon, CalculatorIcon, BarChartIcon, TrophyIcon, GraduationIcon, CheckIcon, InboxIcon } from './Icons.jsx'

// Only the tone (colour) per stage lives here now; the label text comes from
// the single source of truth in workflow.js (stageInfo().badge), so a badge
// and its matching heading can never drift apart. `returned`/`rejected` are
// not workflow stages, so they carry an explicit label here.
const STAGE_TONE = {
  draft: 'b-gray', dept_review: 'b-amber', college_review: 'b-amber', ovcaa_review: 'b-amber',
  capp_evaluation: 'b-blue', apc_review: 'b-blue', bor_approval: 'b-maroon', approved: 'b-green',
  rejected: 'b-red', returned: 'b-red',
}
const STAGE_OFF_WORKFLOW = { rejected: 'Rejected', returned: 'Returned' }

const STAGE_ICON = {
  draft: EditIcon,
  dept_review: LandmarkIcon,
  college_review: BuildingIcon,
  ovcaa_review: ClipboardIcon,
  capp_evaluation: CalculatorIcon,
  apc_review: BarChartIcon,
  bor_approval: TrophyIcon,
  approved: GraduationIcon,
}

export function StageBadge({ stage }) {
  const cls = STAGE_TONE[stage] || 'b-gray'
  const label = STAGE_OFF_WORKFLOW[stage] || stageInfo(stage).badge || stageInfo(stage).label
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
        const StageIcon = STAGE_ICON[s.key]
        return (
          <div key={s.key} className={`step ${done ? 'done' : s.state}`} title={s.label}>
            <div className="num" aria-hidden="true">{done ? <CheckIcon size={15} /> : StageIcon ? <StageIcon size={15} /> : i + 1}</div>
            <div className="stxt">{s.short}<small>{done ? 'Completed' : s.state === 'current' ? 'In progress' : 'Pending'}</small></div>
            {i < steps.length - 1 && <div className="bar" />}
          </div>
        )
      })}
    </div>
  )
}

export function Empty({ icon = <InboxIcon />, title, children }) {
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
