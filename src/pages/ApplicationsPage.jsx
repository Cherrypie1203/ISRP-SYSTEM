import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { getApplications, getApplicationsByFaculty } from '../lib/db.js'
import { computeEvaluation } from '../lib/scoring.js'
import { StageBadge, Empty } from '../components/ui.jsx'
import { fmtDate, fmt2 } from '../lib/format.js'

export default function ApplicationsPage() {
  const { user } = useAuth()
  // Chairs and deans see their OWN applications here (their department/college
  // oversight lives in the queue and reports); only admin sees everything.
  const isFaculty = ['faculty', 'chair', 'dean'].includes(user.role)
  const apps = isFaculty ? getApplicationsByFaculty(user.id) : getApplications()

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{isFaculty ? 'My Applications' : 'All Applications'}</h1>
          <div className="sub">{apps.length} application{apps.length !== 1 ? 's' : ''}</div>
        </div>
        {isFaculty && <Link className="btn btn-gold" to="/applications/new">＋ New Application</Link>}
      </div>

      <div className="card">
        {apps.length === 0 ? (
          <Empty icon="🗂" title="No applications found">
            {isFaculty && <Link to="/applications/new">Create your first application →</Link>}
          </Empty>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  {!isFaculty && <th>Applicant</th>}
                  <th>Applying for</th><th>College</th><th>AY</th><th>Submitted</th><th>Status</th><th>Grand Total</th><th></th>
                </tr>
              </thead>
              <tbody>
                {apps.map((a) => {
                  const ev = computeEvaluation(a)
                  return (
                    <tr key={a.id}>
                      {!isFaculty && <td><b>{a.facultyName}</b><br /><small>{a.employeeId}</small></td>}
                      <td><b>{a.rankCategory}</b></td>
                      <td><small>{a.college}</small></td>
                      <td>{a.academicYear}</td>
                      <td>{fmtDate(a.submittedAt)}</td>
                      <td><StageBadge stage={a.stage} /></td>
                      <td>{fmt2(ev.grandTotal)}<br /><small className="tag-rank">{ev.resultingRank}</small></td>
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
