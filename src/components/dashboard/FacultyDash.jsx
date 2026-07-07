import { Link } from 'react-router-dom'
import { getApplicationsByFaculty } from '../../lib/db.js'
import { stageInfo, ROLES } from '../../lib/workflow.js'
import { computeEvaluation } from '../../lib/scoring.js'
import { Stat, StageBadge, Empty, Stepper, Avatar } from '../ui.jsx'
import { fmtDate, fmt2 } from '../../lib/format.js'

export default function FacultyDash({ user }) {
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
