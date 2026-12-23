import { Link } from 'react-router-dom'
import { getApplications, getApplicationsByFaculty, getUsers, getDepartments, getDepartmentById, getUserCollege } from '../../lib/db.js'
import { stageInfo, scopeFilter, ROLES } from '../../lib/workflow.js'
import { computeEvaluation } from '../../lib/scoring.js'
import { Stat, StageBadge, Empty, Stepper, Avatar } from '../ui.jsx'
import { fmtDate, fmt2 } from '../../lib/format.js'
import { PlusIcon, RotateIcon, CheckCircleIcon, ReturnIcon, BarChartIcon, PartyIcon, BuildingIcon, FolderIcon } from '../Icons.jsx'

// Dual-role dashboard: department/college overview on top,
// the user's own promotion applications below.
export default function ChairDeanDash({ user }) {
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

  // Dean-only: break the college-wide numbers down per department, so a
  // dean overseeing many departments can track each one at a glance
  // instead of reading one flat combined list.
  const byDept = !isChair
    ? getDepartments().filter((d) => d.college === college).map((d) => {
        const deptApps = scoped.filter((a) => a.deptId === d.id)
        const chairUser = getUsers().find((u) => u.role === 'chair' && u.deptId === d.id)
        return {
          dept: d, chairUser,
          pending: deptApps.filter((a) => a.stage === pendingStage).length,
          inPipeline: deptApps.filter((a) => !['approved', 'rejected', 'returned'].includes(a.stage)).length,
          approved: deptApps.filter((a) => a.stage === 'approved').length,
          returned: deptApps.filter((a) => ['rejected', 'returned'].includes(a.stage)).length,
          total: deptApps.length,
        }
      })
    : []

  return (
    <>
      <div className="page-head">
        <div className="flex" style={{ alignItems: 'flex-start' }}>
          <Avatar user={user} size={52} />
          <div>
            <h1 className="page-title">Welcome, {user.name.split(' ')[0]}</h1>
            <div className="sub">{ROLES[user.role].label} · {scopeName || '—'}</div>
          </div>
        </div>
        <div className="flex wrap no-print">
          <Link className="btn btn-primary" to="/queue">Open endorsement queue →</Link>
          <Link className="btn btn-gold" to="/applications/new"><PlusIcon size={16} /> New Promotion Application</Link>
        </div>
      </div>

      <div className="section-title">{isChair ? 'Department' : 'College'} overview — {scopeName}</div>
      <div className="stats">
        <Stat label="Pending your endorsement" value={pending.length} icon="⏳" tone="amber" accent />
        <Stat label="In the pipeline" value={inPipeline.length} icon={<RotateIcon />} tone="blue" />
        <Stat label="Approved (promoted)" value={approved.length} icon={<CheckCircleIcon />} tone="green" />
        <Stat label="Returned / rejected" value={returned.length} icon={<ReturnIcon />} tone="red" />
      </div>

      <div className="card mb">
        <div className="card-head">
          <h2>Applications pending your endorsement</h2>
          <div className="flex no-print">
            <Link to="/reports" className="btn btn-outline btn-sm"><BarChartIcon size={14} /> {isChair ? 'Department' : 'College'} report</Link>
            <Link to="/queue" className="btn btn-outline btn-sm">View queue</Link>
          </div>
        </div>
        {pending.length === 0 ? (
          <Empty icon={<PartyIcon />} title="Nothing awaiting endorsement">No applications from your {isChair ? 'department' : 'college'} are waiting for you.</Empty>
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

      {!isChair && (
        <div className="card mb">
          <div className="card-head"><h2>By department</h2></div>
          {byDept.length === 0 ? (
            <Empty icon={<BuildingIcon size={36} />} title="No departments on file">No departments are listed yet for {college}.</Empty>
          ) : (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Department</th><th>Chairperson</th><th>In pipeline</th><th>Pending your endorsement</th><th>Approved</th><th>Returned / rejected</th></tr></thead>
                <tbody>
                  {byDept.map(({ dept, chairUser, pending: p, inPipeline: ip, approved: ap, returned: rt, total }) => (
                    <tr key={dept.id}>
                      <td><b>{dept.name}</b></td>
                      <td>{chairUser ? chairUser.name : <span className="muted">— unassigned —</span>}</td>
                      <td>{total === 0 ? <span className="muted">—</span> : ip}</td>
                      <td>{total === 0 ? <span className="muted">—</span> : p}</td>
                      <td>{total === 0 ? <span className="muted">—</span> : ap}</td>
                      <td>{total === 0 ? <span className="muted">—</span> : rt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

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
          <Empty icon={<FolderIcon size={36} />} title="No applications yet"><Link to="/applications/new">Start your own promotion application →</Link></Empty>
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
