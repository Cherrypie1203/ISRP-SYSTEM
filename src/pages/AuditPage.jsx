import { useAuth } from '../lib/auth.jsx'
import { getAudit } from '../lib/db.js'
import { Badge, Empty } from '../components/ui.jsx'
import { fmtDateTime } from '../lib/format.js'
import { ShieldIcon } from '../components/Icons.jsx'

const TONE = { LOGIN: 'gray', LOGOUT: 'gray', SUBMIT: 'blue', ENDORSE: 'blue', QUALIFY: 'blue', SCORE: 'maroon', RANK: 'maroon', APPROVE: 'green', RETURN: 'red', CREATE_USER: 'amber', SAVE_DRAFT: 'gray' }

export default function AuditPage() {
  const { user } = useAuth()
  if (user.role !== 'admin') return <div className="card card-pad"><h3>Administrators only.</h3></div>
  const log = getAudit()
  return (
    <>
      <div className="page-head"><div><h1>Audit Log</h1><div className="sub">Complete trail of system actions for accountability & traceability ({log.length} entries)</div></div></div>
      <div className="card">
        {log.length === 0 ? <Empty icon={<ShieldIcon size={36} />} title="No audit entries yet" /> : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>When</th><th>User</th><th>Action</th><th>Description</th></tr></thead>
              <tbody>
                {log.map((e) => (
                  <tr key={e.id}>
                    <td><small>{fmtDateTime(e.createdAt)}</small></td>
                    <td><b>{e.userName}</b></td>
                    <td><Badge tone={TONE[e.action] || 'gray'}>{e.action}</Badge></td>
                    <td><small>{e.description}</small></td>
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
