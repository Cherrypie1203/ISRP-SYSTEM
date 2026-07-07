import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { useToast } from '../lib/toast.jsx'
import { getAccessRequests, getUserByEmail, addUser, updateAccessRequest, addNotification, getDepartmentById, addDepartment, logAudit } from '../lib/db.js'
import { ROLES } from '../lib/workflow.js'
import { Badge } from '../components/ui.jsx'
import emailService from '../services/emailService.js'
import { DEMO_PASSWORD } from '../data/seed.js'
import { ADMIN_REVIEW_EMAIL } from '../data/colleges.js'
import { timeAgo } from '../lib/format.js'

const STATUS_TONE = { pending: 'amber', deferred: 'blue', approved: 'green', rejected: 'red' }
const STATUS_LABEL = { pending: 'Pending', deferred: 'Review Later', approved: 'Approved', rejected: 'Rejected' }
const OPEN = (s) => s === 'pending' || s === 'deferred'

export default function AccessRequestsPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [, force] = useState(0)
  const refresh = () => force((n) => n + 1)
  const [rejecting, setRejecting] = useState(null) // request id with the reason box open
  const [reason, setReason] = useState('')
  const [highlightId, setHighlightId] = useState(null)

  // ---- One-click actions from the notification email ----
  // /access-requests?action=approve|reject&req=<id> (links in the Gmail message).
  // Approve completes automatically; reject opens the reason box (a reason is
  // required because it is emailed to the requester).
  const [params, setParams] = useSearchParams()
  const handledRef = useRef(false) // guards StrictMode double-run / re-renders
  useEffect(() => {
    const action = params.get('action')
    const reqId = params.get('req')
    if (!action || !reqId || handledRef.current || user.role !== 'admin') return
    handledRef.current = true
    setParams({}, { replace: true }) // consume the link so refresh doesn't repeat it
    const r = getAccessRequests().find((x) => x.id === reqId)
    if (!r) { toast.error('That access request could not be found.'); return }
    setHighlightId(r.id)
    if (!OPEN(r.status)) {
      toast.info(`This request was already ${STATUS_LABEL[r.status].toLowerCase()} by ${r.reviewedBy || 'an administrator'}.`)
      return
    }
    if (action === 'approve') accept(r)
    else if (action === 'reject') { setRejecting(r.id); setReason(''); toast.info(`Rejecting ${r.name}'s request — please provide a reason.`) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (user.role !== 'admin') return <div className="card card-pad"><h3>Administrators only.</h3></div>

  // Open requests first (pending before deferred), then the decided ones.
  const reqs = [...getAccessRequests()].sort((a, b) => {
    const w = (r) => (r.status === 'pending' ? 0 : r.status === 'deferred' ? 1 : 2)
    return w(a) - w(b) || b.createdAt.localeCompare(a.createdAt)
  })
  const openCount = reqs.filter((r) => OPEN(r.status)).length

  const accept = async (r) => {
    if (getUserByEmail(r.email)) return toast.error('An account with this email already exists.')
    // Faculty/chair requests may name a department that isn't in the
    // system yet (a college with no departments seeded) — create it now,
    // once, so the account can be scoped to a real dept_id.
    let deptId = r.deptId || null
    if ((r.role === 'chair' || r.role === 'faculty') && !deptId && r.departmentName) {
      try {
        deptId = (await Promise.resolve(addDepartment(r.departmentName, r.college))).id
      } catch (e) {
        return toast.error('Could not create the department: ' + e.message)
      }
    }
    let newUser
    try {
      newUser = await Promise.resolve(addUser({
        name: r.name, email: r.email, role: r.role,
        deptId, college: r.college || null,
        employeeId: r.employeeId || '', position: '',
        password: DEMO_PASSWORD, mustChangePassword: true,
      }))
    } catch (e) {
      return toast.error('Could not create the account: ' + e.message)
    }

    const adminSignature = user.email ? `${user.name} <${user.email}>` : user.name

    updateAccessRequest(r.id, { status: 'approved', reviewedBy: user.name, reviewedAt: new Date().toISOString() })
    logAudit(user, 'APPROVE_ACCESS', `Approved access request of ${r.name} — account created as ${ROLES[r.role].label}`)
    addNotification(newUser.id, 'Access request approved', 'Your access request was approved. A temporary password has been issued. Please sign in and change it.')

    try {
      await emailService.sendEmail({
        to: r.email,
        subject: `ISRP Access Request Approved by ${user.name}`,
        text: `Hello ${r.name},\n\nYour access request has been approved by ${adminSignature}. You can now log in using this temporary password: ${DEMO_PASSWORD}\n\nPlease change your password after first login.\n\nThank you,\n${user.name}`,
        html: `<p>Hello ${r.name},</p><p>Your access request has been approved by <strong>${adminSignature}</strong>. You can now log in using this temporary password: <strong>${DEMO_PASSWORD}</strong></p><p>Please change your password after first login.</p><p>Thank you,<br/>${user.name}</p>`,
      })
      toast.success(`${r.name} approved — account created with role ${ROLES[r.role].short}. Approval email sent.`)
    } catch (e) {
      toast.warn(`${r.name} approved, but email could not be sent: ${e.message}`)
    }

    refresh()
  }

  const reject = async (r) => {
    if (!reason.trim()) return toast.error('Please give a reason — it is included in the email to the requester.')
    const adminSignature = user.email ? `${user.name} <${user.email}>` : user.name

    updateAccessRequest(r.id, { status: 'rejected', reason: reason.trim(), reviewedBy: user.name, reviewedAt: new Date().toISOString() })
    logAudit(user, 'REJECT_ACCESS', `Rejected access request of ${r.name} (${r.email}): ${reason.trim()}`)
    // no in-app notification: rejected requesters have no account — the email below informs them

    try {
      await emailService.sendEmail({
        to: r.email,
        subject: `ISRP Access Request Rejected by ${user.name}`,
        text: `Hello ${r.name},\n\nYour access request has been rejected by ${adminSignature}. Reason: ${reason.trim()}\n\nIf you believe this is a mistake, please contact ${ADMIN_REVIEW_EMAIL}.\n\nThank you,\n${user.name}`,
        html: `<p>Hello ${r.name},</p><p>Your access request has been rejected by <strong>${adminSignature}</strong>. Reason: ${reason.trim()}</p><p>If you believe this is a mistake, please contact ${ADMIN_REVIEW_EMAIL}.</p><p>Thank you,<br/>${user.name}</p>`,
      })
      toast.info(`Request rejected. Email sent to ${r.email}.`)
    } catch (e) {
      toast.warn(`Request rejected, but email could not be sent: ${e.message}`)
    }

    setRejecting(null); setReason(''); refresh()
  }

  const defer = (r) => {
    updateAccessRequest(r.id, { status: 'deferred' })
    logAudit(user, 'DEFER_ACCESS', `Deferred access request of ${r.name} for later review`)
    toast.info('Marked for later review.')
    refresh()
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Access Requests</h1>
          <div className="sub">{openCount} awaiting review · {reqs.length} total</div>
        </div>
      </div>

      {reqs.length === 0 && (
        <div className="card card-pad center"><span className="muted">No access requests yet.</span></div>
      )}

      {reqs.length > 0 && (
        <div className="card">
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Requester</th><th>Desired Role</th><th>College / Unit</th><th>Details</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {reqs.map((r) => (
                  <tr key={r.id} className={highlightId === r.id ? 'row-flash' : ''}>
                    <td>
                      <b>{r.name}</b><br /><small><a className="maroon-link" href={`mailto:${r.email}`}>{r.email}</a></small><br />
                      <small className="muted">{timeAgo(r.createdAt)}</small>
                    </td>
                    <td><Badge tone="maroon">{ROLES[r.role]?.short || r.role}</Badge></td>
                    <td>
                      <small>{r.college || '—'}</small>
                      {(r.role === 'chair' || r.role === 'faculty') && (
                        <><br /><small className="muted">
                          {getDepartmentById(r.deptId)?.name || r.departmentName || '—'}
                          {!r.deptId && r.departmentName && ' (new)'}
                        </small></>
                      )}
                    </td>
                    <td style={{ maxWidth: 220 }}>
                      <small>{r.employeeId && <>Employee ID: <b>{r.employeeId}</b><br /></>}{r.details || <span className="muted">—</span>}</small>
                      {r.status === 'rejected' && r.reason && <><br /><small style={{ color: 'var(--red)' }}>Reason: {r.reason}</small></>}
                    </td>
                    <td><Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge></td>
                    <td className="right" style={{ whiteSpace: 'nowrap' }}>
                      {OPEN(r.status) && rejecting !== r.id && (
                        <div className="flex" style={{ gap: '.35rem', justifyContent: 'flex-end' }}>
                          <button className="btn btn-primary btn-sm" onClick={() => accept(r)}>Accept</button>
                          <button className="btn btn-outline btn-sm" onClick={() => { setRejecting(r.id); setReason('') }}>Reject</button>
                          {r.status === 'pending' && <button className="btn btn-ghost btn-sm" onClick={() => defer(r)}>Later</button>}
                        </div>
                      )}
                      {rejecting === r.id && (
                        <div style={{ minWidth: 240 }}>
                          <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (sent to the requester by email)" style={{ width: '100%', fontSize: '.83rem' }} />
                          <div className="flex" style={{ gap: '.35rem', justifyContent: 'flex-end', marginTop: '.3rem' }}>
                            <button className="btn btn-outline btn-sm" onClick={() => reject(r)}>Confirm Reject</button>
                            <button className="btn btn-ghost btn-sm" onClick={() => { setRejecting(null); setReason('') }}>Cancel</button>
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="hint" style={{ marginTop: '.7rem' }}>
        Accepting creates the account with the requested role assigned in the backend — the user never picks a role at login.
        New accounts get the temporary password <b>{DEMO_PASSWORD}</b> and must set their own at first sign-in.
        Review correspondence goes through <b>{ADMIN_REVIEW_EMAIL}</b>; approval and rejection emails are sent through the configured Gmail SMTP backend when available.
      </div>
    </>
  )
}
