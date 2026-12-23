import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getUsers, resetDatabase, REMOTE } from '../../lib/db.js'
import { ROLES } from '../../lib/workflow.js'
import { Stat, StageBadge } from '../ui.jsx'
import HBar from './HBar.jsx'
import { RefreshIcon, PrinterIcon, FolderIcon, CheckCircleIcon, RotateIcon, TrendingUpIcon, UsersIcon } from '../Icons.jsx'

export default function AdminDash({ all }) {
  const [confirmReset, setConfirmReset] = useState(false)
  const users = getUsers()
  const submitted = all.filter((a) => a.stage !== 'draft')

  const tally = (list, keyFn) => {
    const m = {}
    list.forEach((x) => { const k = keyFn(x); if (k) m[k] = (m[k] || 0) + 1 })
    return Object.entries(m).sort((a, b) => b[1] - a[1])
  }
  const byStage = tally(all, (a) => a.stage)
  const byCollege = tally(submitted, (a) => a.college)
  const byCategory = tally(submitted, (a) => a.rankCategory)

  // Submissions over the last 6 months (by submittedAt)
  const months = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleString('en', { month: 'short' }), count: 0 })
  }
  submitted.forEach((a) => {
    if (!a.submittedAt) return
    const m = months.find((x) => x.key === a.submittedAt.slice(0, 7))
    if (m) m.count++
  })
  const trendMax = Math.max(1, ...months.map((m) => m.count))
  const maxStage = Math.max(1, ...byStage.map(([, n]) => n))
  const maxCollege = Math.max(1, ...byCollege.map(([, n]) => n))
  const maxCat = Math.max(1, ...byCategory.map(([, n]) => n))

  const approvalRate = submitted.length
    ? Math.round((submitted.filter((a) => a.stage === 'approved').length / submitted.length) * 100)
    : 0

  return (
    <>
      <div className="page-head">
        <div><h1>Administrator Dashboard</h1><div className="sub">System overview, monitoring & analytics</div></div>
        <div className="flex wrap no-print">
          {!REMOTE && (
            <button
              className="btn btn-outline" title="Wipe all local data and restore the seeded demo state"
              onClick={() => setConfirmReset(true)}
            ><RefreshIcon /> Reset demo data</button>
          )}
          <button className="btn btn-outline" onClick={() => window.print()}><PrinterIcon /> Export / Print</button>
          <Link className="btn btn-primary" to="/reports">Open reports →</Link>
        </div>
      </div>
      <div className="stats">
        <Stat label="Total applications" value={all.length} icon={<FolderIcon />} accent />
        <Stat label="Approved" value={all.filter((a) => a.stage === 'approved').length} icon={<CheckCircleIcon />} tone="green" />
        <Stat label="In review" value={all.filter((a) => !['approved', 'rejected', 'draft'].includes(a.stage)).length} icon={<RotateIcon />} tone="amber" />
        <Stat label="Approval rate" value={approvalRate + '%'} icon={<TrendingUpIcon />} tone="gold" />
        <Stat label="Registered users" value={users.length} icon={<UsersIcon />} tone="blue" />
      </div>

      <div className="grid-2">
        <div className="card card-pad">
          <h3>Applications by workflow stage</h3>
          <div className="divider" />
          {byStage.length === 0 ? <span className="muted">No data</span> : byStage.map(([s, n]) => (
            <div className="hbar-row" key={s} title={`${n} application${n !== 1 ? 's' : ''}`}>
              <span className="lbl"><StageBadge stage={s} /></span>
              <span className="track"><span className={`fill ${s === 'approved' ? 'f-green' : s === 'rejected' || s === 'returned' ? 'f-red' : 'f-maroon'}`} style={{ width: Math.max(4, (n / maxStage) * 100) + '%' }} /></span>
              <span className="n">{n}</span>
            </div>
          ))}
        </div>
        <div className="card card-pad">
          <h3>Submissions — last 6 months</h3>
          <div className="divider" />
          <div className="vbar-chart" role="img" aria-label="Monthly submission counts">
            {months.map((m) => (
              <div className="vbar" key={m.key} title={`${m.label}: ${m.count}`}>
                <span className="cnt">{m.count || ''}</span>
                <span className="bar" style={{ height: Math.max(4, (m.count / trendMax) * 100) + '%' }} />
                <span className="mo">{m.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-2 mt">
        <div className="card card-pad">
          <h3>Applications by college</h3>
          <div className="divider" />
          {byCollege.length === 0 ? <span className="muted">No submissions yet</span>
            : byCollege.map(([c, n]) => <HBar key={c} label={c} value={n} max={maxCollege} tone="gold" />)}
        </div>
        <div className="card card-pad">
          <h3>Applications by rank category</h3>
          <div className="divider" />
          {byCategory.length === 0 ? <span className="muted">No submissions yet</span>
            : byCategory.map(([c, n]) => <HBar key={c} label={c} value={n} max={maxCat} />)}
          <div className="divider" />
          <h3>Users by role</h3>
          {Object.entries(users.reduce((m, u) => { m[u.role] = (m[u.role] || 0) + 1; return m }, {})).map(([r, n]) => (
            <div className="kv" key={r}><span className="k">{ROLES[r]?.label || r}</span><span className="v">{n}</span></div>
          ))}
        </div>
      </div>
      {confirmReset && (
        <div className="modal-scrim" onClick={() => setConfirmReset(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="reset-title">
            <h3 id="reset-title">Reset demo data?</h3>
            <p className="muted">This wipes all local data and restores the seeded demo state. This cannot be undone.</p>
            <div className="flex" style={{ justifyContent: 'flex-end', gap: '.5rem', marginTop: '1rem' }}>
              <button className="btn btn-ghost" onClick={() => setConfirmReset(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => { resetDatabase(); window.location.reload() }}>Reset data</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
