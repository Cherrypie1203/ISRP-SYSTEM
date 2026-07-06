import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { getApplications, getApplicationsByFaculty, getUsers, getDepartmentById, getUserCollege, resetDatabase, REMOTE } from '../lib/db.js'
import { availableAction, stageInfo, scopeFilter, ROLES } from '../lib/workflow.js'
import { computeEvaluation } from '../lib/scoring.js'
import { Stat, StageBadge, Empty, Stepper, Avatar } from '../components/ui.jsx'
import { fmtDate, fmt2 } from '../lib/format.js'

export default function DashboardPage() {
  const { user } = useAuth()
  const all = getApplications()

  if (user.role === 'faculty') return <FacultyDash user={user} />
  if (user.role === 'chair' || user.role === 'dean') return <ChairDeanDash user={user} />

  // Queue for reviewer roles
  const queue = all.filter((a) => availableAction(a.stage, user.role))
  const inProgress = all.filter((a) => !['approved', 'rejected', 'draft'].includes(a.stage))
  const approved = all.filter((a) => a.stage === 'approved')

  if (user.role === 'admin') return <AdminDash all={all} />

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">{ROLES[user.role].short} Dashboard</h1>
          <div className="sub">{user.name} · {user.position}</div>
        </div>
        <Link className="btn btn-primary" to="/queue">Open work queue →</Link>
      </div>

      <div className="stats">
        <Stat label="Awaiting your action" value={queue.length} icon="⏳" tone="amber" accent />
        <Stat label="In the pipeline" value={inProgress.length} icon="🔁" tone="blue" />
        <Stat label="Approved (promoted)" value={approved.length} icon="✅" tone="green" />
        <Stat label="Total applications" value={all.length} icon="🗂" />
      </div>

      <div className="card">
        <div className="card-head"><h2>Applications awaiting your action</h2><Link to="/queue" className="btn btn-outline btn-sm">View all</Link></div>
        {queue.length === 0 ? (
          <Empty icon="🎉" title="You're all caught up" >No applications are currently waiting for your review.</Empty>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Applicant</th><th>College</th><th>Applying for</th><th>Stage</th><th></th></tr></thead>
              <tbody>
                {queue.map((a) => (
                  <tr key={a.id}>
                    <td><b>{a.facultyName}</b><br /><small>{a.employeeId}</small></td>
                    <td>{a.college}</td>
                    <td>{a.rankCategory}</td>
                    <td><StageBadge stage={a.stage} /></td>
                    <td className="right"><Link to={`/applications/${a.id}`} className="btn btn-primary btn-sm">Review</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

function FacultyDash({ user }) {
  const apps = getApplicationsByFaculty(user.id)
  const active = apps.filter((a) => !['approved', 'rejected'].includes(a.stage))
  const approved = apps.filter((a) => a.stage === 'approved')
  // Most recently updated application that is moving through the workflow
  const current = [...apps]
    .filter((a) => !['approved', 'rejected'].includes(a.stage))
    .sort((a, b) => (b.submittedAt || b.createdAt || '').localeCompare(a.submittedAt || a.createdAt || ''))[0]

  return (
    <>
      <div className="page-head">
        <div className="flex" style={{ alignItems: 'flex-start' }}>
          <Avatar user={user} size={52} />
          <div>
            <h1 className="page-title">Welcome, {user.name.split(' ')[0]} 👋</h1>
            <div className="sub">{user.position} · {ROLES.faculty.label}</div>
          </div>
        </div>
        <div className="flex wrap no-print">
          <button className="btn btn-outline" onClick={() => window.print()} title="Print or save your records as PDF">🖨 Export / Print</button>
          <Link className="btn btn-gold" to="/applications/new">＋ New Promotion Application</Link>
        </div>
      </div>

      <div className="stats">
        <Stat label="Active applications" value={active.length} icon="📨" tone="amber" accent />
        <Stat label="Approved promotions" value={approved.length} icon="🏅" tone="green" />
        <Stat label="Total applications" value={apps.length} icon="🗂" tone="blue" />
      </div>

      {current && (
        <div className="card mb">
          <div className="card-head">
            <h2>Promotion Progress — {current.rankCategory}</h2>
            <Link to={`/applications/${current.id}`} className="btn btn-outline btn-sm no-print">Open →</Link>
          </div>
          <div className="card-pad" style={{ paddingTop: '.6rem' }}>
            <Stepper stage={current.stage} />
            <div className="muted" style={{ fontSize: '.83rem' }}>
              Currently at: <b>{stageInfo(current.stage).label}</b>
              {current.submittedAt && <> · submitted {fmtDate(current.submittedAt)}</>}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-head"><h2>My Applications</h2><Link to="/applications" className="btn btn-outline btn-sm">View all</Link></div>
        {apps.length === 0 ? (
          <Empty icon="🗂" title="No applications yet"><Link to="/applications/new">Start your first promotion application →</Link></Empty>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Applying for</th><th>Academic Year</th><th>Submitted</th><th>Status</th><th>Projected</th><th></th></tr></thead>
              <tbody>
                {apps.map((a) => {
                  const ev = computeEvaluation(a)
                  return (
                    <tr key={a.id}>
                      <td><b>{a.rankCategory}</b></td>
                      <td>{a.academicYear}</td>
                      <td>{fmtDate(a.submittedAt)}</td>
                      <td><StageBadge stage={a.stage} /></td>
                      <td>{fmt2(ev.grandTotal)} pts<br /><small className="tag-rank">{ev.resultingRank}</small></td>
                      <td className="right"><Link to={`/applications/${a.id}`} className="btn btn-outline btn-sm">Open</Link></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

// Dual-role dashboard: department/college overview on top,
// the user's own promotion applications below.
function ChairDeanDash({ user }) {
  const isChair = user.role === 'chair'
  const college = getUserCollege(user)
  const scopeName = isChair ? getDepartmentById(user.deptId)?.name : college
  const pendingStage = isChair ? 'dept_review' : 'college_review'

  const scoped = getApplications().filter(scopeFilter(user, college)).filter((a) => a.stage !== 'draft')
  const pending = scoped.filter((a) => a.stage === pendingStage && a.facultyId !== user.id)
  const inPipeline = scoped.filter((a) => !['approved', 'rejected', 'returned'].includes(a.stage))
  const approved = scoped.filter((a) => a.stage === 'approved')
  const returned = scoped.filter((a) => ['rejected', 'returned'].includes(a.stage))

  const myApps = getApplicationsByFaculty(user.id)
  const myActive = [...myApps]
    .filter((a) => !['approved', 'rejected'].includes(a.stage))
    .sort((a, b) => (b.submittedAt || b.createdAt || '').localeCompare(a.submittedAt || a.createdAt || ''))[0]

  return (
    <>
      <div className="page-head">
        <div className="flex" style={{ alignItems: 'flex-start' }}>
          <Avatar user={user} size={52} />
          <div>
            <h1 className="page-title">Welcome, {user.name.split(' ')[0]} 👋</h1>
            <div className="sub">{ROLES[user.role].label} · {scopeName || '—'}</div>
          </div>
        </div>
        <div className="flex wrap no-print">
          <Link className="btn btn-primary" to="/queue">Open endorsement queue →</Link>
          <Link className="btn btn-gold" to="/applications/new">＋ New Promotion Application</Link>
        </div>
      </div>

      <div className="section-title">{isChair ? 'Department' : 'College'} overview — {scopeName}</div>
      <div className="stats">
        <Stat label="Pending your endorsement" value={pending.length} icon="⏳" tone="amber" accent />
        <Stat label="In the pipeline" value={inPipeline.length} icon="🔁" tone="blue" />
        <Stat label="Approved (promoted)" value={approved.length} icon="✅" tone="green" />
        <Stat label="Returned / rejected" value={returned.length} icon="↩" tone="red" />
      </div>

      <div className="card mb">
        <div className="card-head">
          <h2>Applications pending your endorsement</h2>
          <div className="flex no-print">
            <Link to="/reports" className="btn btn-outline btn-sm">📊 {isChair ? 'Department' : 'College'} report</Link>
            <Link to="/queue" className="btn btn-outline btn-sm">View queue</Link>
          </div>
        </div>
        {pending.length === 0 ? (
          <Empty icon="🎉" title="Nothing awaiting endorsement">No applications from your {isChair ? 'department' : 'college'} are waiting for you.</Empty>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Applicant</th><th>Applying for</th><th>Submitted</th><th>Stage</th><th></th></tr></thead>
              <tbody>
                {pending.map((a) => (
                  <tr key={a.id}>
                    <td><b>{a.facultyName}</b><br /><small>{a.employeeId} · {a.currentRank}</small></td>
                    <td>{a.rankCategory}</td>
                    <td>{fmtDate(a.submittedAt)}</td>
                    <td><StageBadge stage={a.stage} /></td>
                    <td className="right"><Link to={`/applications/${a.id}`} className="btn btn-primary btn-sm">Review & endorse</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="section-title">My own promotion</div>
      {myActive && (
        <div className="card mb">
          <div className="card-head">
            <h2>Promotion Progress — {myActive.rankCategory}</h2>
            <Link to={`/applications/${myActive.id}`} className="btn btn-outline btn-sm no-print">Open →</Link>
          </div>
          <div className="card-pad" style={{ paddingTop: '.6rem' }}>
            <Stepper stage={myActive.stage} />
            <div className="muted" style={{ fontSize: '.83rem' }}>
              Currently at: <b>{stageInfo(myActive.stage).label}</b>
              {myActive.submittedAt && <> · submitted {fmtDate(myActive.submittedAt)}</>}
            </div>
          </div>
        </div>
      )}
      <div className="card">
        <div className="card-head"><h2>My Applications</h2><Link to="/applications" className="btn btn-outline btn-sm">View all</Link></div>
        {myApps.length === 0 ? (
          <Empty icon="🗂" title="No applications yet"><Link to="/applications/new">Start your own promotion application →</Link></Empty>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Applying for</th><th>Academic Year</th><th>Submitted</th><th>Status</th><th>Projected</th><th></th></tr></thead>
              <tbody>
                {myApps.map((a) => {
                  const ev = computeEvaluation(a)
                  return (
                    <tr key={a.id}>
                      <td><b>{a.rankCategory}</b></td>
                      <td>{a.academicYear}</td>
                      <td>{fmtDate(a.submittedAt)}</td>
                      <td><StageBadge stage={a.stage} /></td>
                      <td>{fmt2(ev.grandTotal)} pts<br /><small className="tag-rank">{ev.resultingRank}</small></td>
                      <td className="right"><Link to={`/applications/${a.id}`} className="btn btn-outline btn-sm">Open</Link></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

// Horizontal bar for the analytics cards; width is relative to the largest value.
function HBar({ label, value, max, tone = 'maroon' }) {
  const pct = max > 0 ? Math.max(4, (value / max) * 100) : 0
  return (
    <div className="hbar-row" title={`${label}: ${value}`}>
      <span className="lbl">{label}</span>
      <span className="track"><span className={`fill f-${tone}`} style={{ width: pct + '%' }} /></span>
      <span className="n">{value}</span>
    </div>
  )
}

function AdminDash({ all }) {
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
              onClick={() => {
                if (window.confirm('Reset ALL demo data back to the seeded state? This cannot be undone.')) {
                  resetDatabase(); window.location.reload()
                }
              }}
            >↺ Reset demo data</button>
          )}
          <button className="btn btn-outline" onClick={() => window.print()}>🖨 Export / Print</button>
          <Link className="btn btn-primary" to="/reports">Open reports →</Link>
        </div>
      </div>
      <div className="stats">
        <Stat label="Total applications" value={all.length} icon="🗂" accent />
        <Stat label="Approved" value={all.filter((a) => a.stage === 'approved').length} icon="✅" tone="green" />
        <Stat label="In review" value={all.filter((a) => !['approved', 'rejected', 'draft'].includes(a.stage)).length} icon="🔁" tone="amber" />
        <Stat label="Approval rate" value={approvalRate + '%'} icon="📈" tone="gold" />
        <Stat label="Registered users" value={users.length} icon="👥" tone="blue" />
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
            : byCollege.map(([c, n]) => <HBar key={c} label={c.replace(/^College of /, '')} value={n} max={maxCollege} tone="gold" />)}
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
    </>
  )
}
