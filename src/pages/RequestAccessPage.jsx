import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../lib/toast.jsx'
import { ROLES } from '../lib/workflow.js'
import { getUsers, getUserByEmail, getOpenAccessRequestByEmail, addAccessRequest, addNotification, logAudit } from '../lib/db.js'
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
  const [f, setF] = useState({ name: '', email: '', role: 'faculty', college: '', employeeId: '', details: '' })
  const [sent, setSent] = useState(false)
  const year = new Date().getFullYear()
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const email = f.email.trim().toLowerCase()
    if (!f.name.trim()) return toast.error('Please enter your full name.')
    if (!EMAIL_OK.test(email)) return toast.error('Please use your MSU institutional email or a Gmail address.')
    if (!f.employeeId.trim()) return toast.error('Please enter your Employee ID.')
    if (!f.college) return toast.error('Please select your college / academic unit.')
    if (getUserByEmail(email)) return toast.error('An account with this email already exists — try logging in instead.')
    if (getOpenAccessRequestByEmail(email)) return toast.error('A request for this email is already awaiting review.')

    const req = addAccessRequest({
      name: f.name.trim(), email, role: f.role,
      college: f.college, employeeId: f.employeeId.trim(), details: f.details.trim(),
    })
    getUsers().filter((u) => u.role === 'admin').forEach((a) =>
      addNotification(a.id, 'New access request', `${req.name} requested ${ROLES[req.role].label} access.`))

    // One-click review links: clicking in Gmail opens the ISRP app, which
    // asks the admin to sign in (if needed) and then completes the action.
    const origin = window.location.origin
    const approveUrl = `${origin}/access-requests?action=approve&req=${req.id}`
    const rejectUrl = `${origin}/access-requests?action=reject&req=${req.id}`
    const btn = (url, label, bg) =>
      `<a href="${url}" style="display:inline-block;padding:10px 22px;margin-right:10px;border-radius:8px;background:${bg};color:#ffffff;font-weight:bold;text-decoration:none;font-family:Arial,sans-serif">${label}</a>`

    try {
      await emailService.sendEmail({
        to: ADMIN_REVIEW_EMAIL,
        subject: `New ISRP access request — ${req.name} (${ROLES[req.role].label})`,
        text: `A new access request has been submitted by ${req.name} (${req.email}) for the role ${ROLES[req.role].label}.\n\nCollege: ${req.college}\nEmployee ID: ${req.employeeId}${req.details ? `\nDetails: ${req.details}` : ''}\n\nApprove: ${approveUrl}\nReject: ${rejectUrl}`,
        html: `
          <div style="font-family:Arial,sans-serif;color:#1f2430;max-width:560px">
            <h2 style="color:#7b1113;margin:0 0 .6em">New ISRP access request</h2>
            <p>A new access request has been submitted by <strong>${req.name}</strong>
              (<a href="mailto:${req.email}">${req.email}</a>) for the role <strong>${ROLES[req.role].label}</strong>.</p>
            <table style="border-collapse:collapse;font-size:14px;margin:12px 0">
              <tr><td style="padding:4px 12px 4px 0;color:#6b7280">College / Unit</td><td><b>${req.college || '—'}</b></td></tr>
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
                  <select value={f.role} onChange={set('role')}>
                    {REQUESTABLE.map((r) => <option key={r} value={r}>{ROLES[r].label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>College / Academic Unit</label>
                  <select value={f.college} onChange={set('college')} required>
                    <option value="">— Select your college —</option>
                    {COLLEGES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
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
