import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../lib/toast.jsx'
import { ROLES } from '../lib/workflow.js'
import { getUsers, getUserByEmail, getOpenAccessRequestByEmail, getDepartmentsByCollege, addAccessRequest, addNotification, logAudit, REMOTE } from '../lib/db.js'
import { supabase, rowToDept } from '../lib/remoteDb.js'
import emailService from '../services/emailService.js'
import { COLLEGES, ADMIN_REVIEW_EMAIL } from '../data/colleges.js'
import Seal from '../components/Seal.jsx'

// Roles a visitor may request. Admin accounts are never self-service.
const REQUESTABLE = ['faculty', 'chair', 'dean', 'ovcaa', 'capp', 'apc', 'bor']
// MSU institutional email (msumarawi.edu.ph, msumain.edu.ph, …) or a Gmail address.
const EMAIL_OK = /@((\w[\w-]*\.)*msu[\w-]*\.edu\.ph|gmail\.com)$/i

export default function RequestAccessPage() {
  const toast = useToast()
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', email: '', role: 'faculty', college: '', deptId: '', departmentName: '', employeeId: '', details: '' })
  const [sent, setSent] = useState(false)
  const year = new Date().getFullYear()
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  // This page runs before sign-in, so in remote mode db.js's synchronous
  // cache (only populated by bootstrap() after login) is empty — fetch
  // departments straight from Supabase instead (anon-readable, see
  // migration 008). Local mode keeps using the already-loaded cache.
  const [remoteDepts, setRemoteDepts] = useState([])
  useEffect(() => {
    if (!REMOTE) return
    let cancelled = false
    supabase.from('departments').select('*').then(({ data, error }) => {
      if (!cancelled && !error) setRemoteDepts((data || []).map(rowToDept))
    })
    return () => { cancelled = true }
  }, [])

  // Faculty and chairs are department-scoped (dean/ovcaa/capp/apc/bor are
  // college- or system-wide) — the department picker applies to both roles
  // so a faculty account's dept_id keeps matching their real chairperson's
  // scope, and only lists departments belonging to the chosen college.
  const needsDept = f.role === 'faculty' || f.role === 'chair'
  const collegeDepts = f.college
    ? (REMOTE ? remoteDepts.filter((d) => d.college === f.college) : getDepartmentsByCollege(f.college))
    : []
  const NOT_LISTED = '__not_listed__'

  const submit = async (e) => {
    e.preventDefault()
    const email = f.email.trim().toLowerCase()
    const realDeptId = f.deptId && f.deptId !== NOT_LISTED ? f.deptId : null
    if (!f.name.trim()) return toast.error('Please enter your full name.')
    if (!EMAIL_OK.test(email)) return toast.error('Please use your MSU institutional email or a Gmail address.')
    if (!f.employeeId.trim()) return toast.error('Please enter your Employee ID.')
    if (!f.college) return toast.error('Please select your college / academic unit.')
    if (needsDept && !realDeptId && !f.departmentName.trim()) return toast.error('Please select your department, or name it if it isn\'t listed.')

    // This page runs pre-login, so in remote mode db.js's synchronous
    // cache (populated only after sign-in) can't answer these — call the
    // narrow anon-callable RPCs instead (migration 010). Local mode keeps
    // using the already-loaded cache.
    if (REMOTE) {
      const [{ data: emailExists }, { data: hasOpenRequest }] = await Promise.all([
        supabase.rpc('email_has_account', { check_email: email }),
        supabase.rpc('email_has_open_request', { check_email: email }),
      ])
      if (emailExists) return toast.error('An account with this email already exists — try logging in instead.')
      if (hasOpenRequest) return toast.error('A request for this email is already awaiting review.')
    } else {
      if (getUserByEmail(email)) return toast.error('An account with this email already exists — try logging in instead.')
      if (getOpenAccessRequestByEmail(email)) return toast.error('A request for this email is already awaiting review.')
    }

    const req = addAccessRequest({
      name: f.name.trim(), email, role: f.role,
      college: f.college, employeeId: f.employeeId.trim(), details: f.details.trim(),
      ...(needsDept ? { deptId: realDeptId, departmentName: realDeptId ? null : f.departmentName.trim() } : {}),
    })
    getUsers().filter((u) => u.role === 'admin').forEach((a) =>
      addNotification(a.id, 'New access request', `${req.name} requested ${ROLES[req.role].label} access.`))

    // Reject always opens the app (a reason has to be typed, so it can't be
    // one-click). Approve is truly one-click in remote mode — server.js
    // mints a signed link that completes the action on its own; only
    // meaningful once the request actually exists in the real database, so
    // local mode keeps the old in-app link (nothing to click through to
    // otherwise). Falls back to the in-app link if minting fails for any
    // reason (backend not configured/reachable yet).
    const origin = window.location.origin
    const inAppApproveUrl = `${origin}/access-requests?action=approve&req=${req.id}`
    const approveUrl = (REMOTE && await emailService.mintApproveLink(req.id)) || inAppApproveUrl
    const rejectUrl = `${origin}/access-requests?action=reject&req=${req.id}`
    const btn = (url, label, bg) =>
      `<a href="${url}" style="display:inline-block;padding:10px 22px;margin-right:10px;border-radius:8px;background:${bg};color:#ffffff;font-weight:bold;text-decoration:none;font-family:Arial,sans-serif">${label}</a>`
    const deptLabel = needsDept ? (req.deptId ? collegeDepts.find((d) => d.id === req.deptId)?.name : req.departmentName) : null

    try {
      await emailService.sendEmail({
        to: ADMIN_REVIEW_EMAIL,
        subject: `New ISRP access request — ${req.name} (${ROLES[req.role].label})`,
        text: `A new access request has been submitted by ${req.name} (${req.email}) for the role ${ROLES[req.role].label}.\n\nCollege: ${req.college}${deptLabel ? `\nDepartment: ${deptLabel}` : ''}\nEmployee ID: ${req.employeeId}${req.details ? `\nDetails: ${req.details}` : ''}\n\nApprove: ${approveUrl}\nReject: ${rejectUrl}`,
        html: `
          <div style="font-family:Arial,sans-serif;color:#1f2430;max-width:560px">
            <h2 style="color:#7b1113;margin:0 0 .6em">New ISRP access request</h2>
            <p>A new access request has been submitted by <strong>${req.name}</strong>
              (<a href="mailto:${req.email}">${req.email}</a>) for the role <strong>${ROLES[req.role].label}</strong>.</p>
            <table style="border-collapse:collapse;font-size:14px;margin:12px 0">
              <tr><td style="padding:4px 12px 4px 0;color:#6b7280">College / Unit</td><td><b>${req.college || '—'}</b></td></tr>
              ${deptLabel ? `<tr><td style="padding:4px 12px 4px 0;color:#6b7280">Department</td><td><b>${deptLabel}</b>${!req.deptId ? ' <span style="color:#c0392b">(not yet in system — will be created on approval)</span>' : ''}</td></tr>` : ''}
              <tr><td style="padding:4px 12px 4px 0;color:#6b7280">Employee ID</td><td><b>${req.employeeId || '—'}</b></td></tr>
              ${req.details ? `<tr><td style="padding:4px 12px 4px 0;color:#6b7280">Details</td><td>${req.details}</td></tr>` : ''}
            </table>
            <p style="margin:18px 0">
              ${btn(approveUrl, '✓ Approve request', '#1b8a5a')}
              ${btn(rejectUrl, '✕ Reject request', '#c0392b')}
            </p>
            <p style="color:#6b7280;font-size:12px">The link opens the ISRP system on your reviewing device —
            sign in as administrator and the action completes automatically.</p>
          </div>`,
      })
    } catch (e) {
      console.warn('Failed to send access request email:', e.message)
      toast.warn('Request submitted, but admin notification email could not be sent. Please check the backend logs.')
    }

    logAudit(null, 'ACCESS_REQUEST', `${req.name} (${req.email}) requested ${ROLES[req.role].label} access`)
    setSent(true)
  }

  return (
    <div className="auth-page">
      <img className="landing-bg" src="/campus-bg.jpg" alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      <div className="landing-overlay" />

      <div className="auth-card">
        <div className="center" style={{ marginTop: '-58px', marginBottom: '.4rem' }}>
          <Seal size={96} glow />
        </div>

        {sent ? (
          <>
            <h1 className="auth-title">Request Submitted</h1>
            <p className="center" style={{ fontSize: '.92rem' }}>
              Thank you, <b>{f.name.trim()}</b>. Your request has been forwarded to the system
              administrator for review via <b>{ADMIN_REVIEW_EMAIL}</b>. Once it is reviewed you will
              receive an email at <b>{f.email.trim()}</b> — if approved, it includes your temporary
              password; you set your own at first login.
            </p>
            <button className="btn btn-gold btn-block" style={{ marginTop: '.6rem' }} onClick={() => nav('/login')}>Back to Log In</button>
          </>
        ) : (
          <>
            <h1 className="auth-title">Request Account Access</h1>
            <p className="center" style={{ color: 'var(--maroon)', fontSize: '.9rem', marginTop: '-.2rem' }}>
              Your role is assigned by the administrator after review.
            </p>

            <form onSubmit={submit} style={{ marginTop: '1.2rem' }}>
              <div className="auth-fields">
                <div className="field">
                  <label>Full Name</label>
                  <input value={f.name} onChange={set('name')} placeholder="e.g. Juan A. Dela Cruz" required />
                </div>
                <div className="field">
                  <label>Email Address</label>
                  <input type="email" value={f.email} onChange={set('email')} placeholder="your.email@msumarawi.edu.ph" required />
                  <div className="hint">MSU institutional email or a verified Gmail address.</div>
                </div>
                <div className="field">
                  <label>Desired Role</label>
                  <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value, deptId: '', departmentName: '' })}>
                    {REQUESTABLE.map((r) => <option key={r} value={r}>{ROLES[r].label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>College / Academic Unit</label>
                  <select value={f.college} onChange={(e) => setF({ ...f, college: e.target.value, deptId: '', departmentName: '' })} required>
                    <option value="">— Select your college —</option>
                    {COLLEGES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                {needsDept && f.college && (
                  <div className="field">
                    <label>Department</label>
                    {collegeDepts.length > 0 && f.deptId !== NOT_LISTED ? (
                      <select
                        value={f.deptId}
                        onChange={(e) => setF({ ...f, deptId: e.target.value, departmentName: '' })}
                        required
                      >
                        <option value="">— Select your department —</option>
                        {collegeDepts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                        <option value={NOT_LISTED}>My department isn't listed…</option>
                      </select>
                    ) : (
                      <>
                        <input
                          value={f.departmentName}
                          onChange={set('departmentName')}
                          placeholder="e.g. Department of Marine Biology"
                          required
                        />
                        {collegeDepts.length > 0 && (
                          <div className="hint">
                            <a href="#" className="maroon-link" onClick={(e) => { e.preventDefault(); setF({ ...f, deptId: '', departmentName: '' }) }}>← Choose from the list instead</a>
                          </div>
                        )}
                      </>
                    )}
                    <div className="hint">The administrator confirms this on approval; if it isn't in the system yet, it's created for you.</div>
                  </div>
                )}
                <div className="field">
                  <label>Employee ID</label>
                  <input value={f.employeeId} onChange={set('employeeId')} placeholder="e.g. 15242" required />
                </div>
                <div className="field">
                  <label>Supporting Details <span className="muted">(optional)</span></label>
                  <textarea rows={2} value={f.details} onChange={set('details')} placeholder="Position, unit, or anything that helps the admin verify your identity" />
                </div>
              </div>

              <button className="btn btn-gold btn-block" type="submit" style={{ marginTop: '1rem', padding: '.85em' }}>Submit Request</button>
              <div className="hint center" style={{ marginTop: '.55rem' }}>Requests are reviewed by the system administrator through {ADMIN_REVIEW_EMAIL}.</div>
            </form>
          </>
        )}

        <div className="center" style={{ marginTop: '.9rem' }}>
          <a href="#" className="maroon-link" onClick={(e) => { e.preventDefault(); nav('/login') }}>← Back to Log In</a>
        </div>
      </div>

      <div className="auth-foot">Mindanao State University – Main Campus · {year}</div>
    </div>
  )
}
