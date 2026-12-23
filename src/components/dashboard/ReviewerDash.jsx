import { Link } from 'react-router-dom'
import { availableAction, ROLES } from '../../lib/workflow.js'
import { Stat, StageBadge, Empty } from '../ui.jsx'
import { RotateIcon, CheckCircleIcon, FolderIcon, PartyIcon, BuildingIcon } from '../Icons.jsx'

// Shared dashboard for OVCAA/CAPP/APC/BOR — each reviews across every
// college at their own workflow stage (not one scoped department/college
// like chair/dean), so the queue + a college breakdown is enough on its
// own (no per-role customization needed beyond availableAction()).
export default function ReviewerDash({ user, all }) {
  const queue = all.filter((a) => availableAction(a.stage, user.role))
  const inProgress = all.filter((a) => !['approved', 'rejected', 'draft'].includes(a.stage))
  const approved = all.filter((a) => a.stage === 'approved')

  // Break the flat totals down per college so tracking many colleges at
  // once doesn't mean reading one combined list (same idea as the
  // chair/dean "By department" card, one level up).
  const submitted = all.filter((a) => a.stage !== 'draft')
  const byCollege = Object.entries(
    submitted.reduce((m, a) => { if (a.college) (m[a.college] ||= []).push(a); return m }, {})
  ).map(([college, apps]) => ({
    college,
    pending: apps.filter((a) => availableAction(a.stage, user.role)).length,
    inPipeline: apps.filter((a) => !['approved', 'rejected', 'returned'].includes(a.stage)).length,
    approved: apps.filter((a) => a.stage === 'approved').length,
    returned: apps.filter((a) => ['rejected', 'returned'].includes(a.stage)).length,
    total: apps.length,
  })).sort((a, b) => b.total - a.total)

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
        <Stat label="In the pipeline" value={inProgress.length} icon={<RotateIcon />} tone="blue" />
        <Stat label="Approved (promoted)" value={approved.length} icon={<CheckCircleIcon />} tone="green" />
        <Stat label="Total applications" value={all.length} icon={<FolderIcon />} />
      </div>

      <div className="card mb">
        <div className="card-head"><h2>Applications awaiting your action</h2><Link to="/queue" className="btn btn-outline btn-sm">View all</Link></div>
        {queue.length === 0 ? (
          <Empty icon={<PartyIcon />} title="You're all caught up">No applications are currently waiting for your review.</Empty>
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

      <div className="card">
        <div className="card-head"><h2>By college</h2></div>
        {byCollege.length === 0 ? (
          <Empty icon={<BuildingIcon size={36} />} title="No submissions yet">No applications have been submitted from any college yet.</Empty>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>College</th><th>In pipeline</th><th>Awaiting your action</th><th>Approved</th><th>Returned / rejected</th></tr></thead>
              <tbody>
                {byCollege.map(({ college, pending: p, inPipeline: ip, approved: ap, returned: rt }) => (
                  <tr key={college}>
                    <td><b>{college}</b></td>
                    <td>{ip}</td>
                    <td>{p}</td>
                    <td>{ap}</td>
                    <td>{rt}</td>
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
