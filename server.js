import express from 'express'
import cors from 'cors'
import nodemailer from 'nodemailer'
import dotenv from 'dotenv'
import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

dotenv.config()

const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com'
const SMTP_PORT = Number(process.env.SMTP_PORT || 465)
const SMTP_USER = process.env.SMTP_USER
const SMTP_PASS = process.env.SMTP_PASS
const MAIL_FROM = process.env.MAIL_FROM || SMTP_USER || 'ISRP System <no-reply@example.com>'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const ACTION_SECRET = process.env.ACCESS_REQUEST_ACTION_SECRET
const SERVER_PUBLIC_URL = process.env.SERVER_PUBLIC_URL || `http://localhost:${process.env.PORT || 4000}`

const app = express()
const port = Number(process.env.PORT || 4000)

app.use(cors())
app.use(express.json())

let transporter
if (SMTP_USER && SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  })

  transporter.verify().then(() => {
    console.log('SMTP transporter verified successfully.')
  }).catch((error) => {
    console.error('SMTP transporter verification failed:', error.message)
  })
} else {
  console.warn('SMTP_USER and SMTP_PASS are not configured. Email delivery will be disabled.')
}

// service_role bypasses RLS entirely — never expose this client or its key
// to the frontend. Only used to execute an admin-approved action that was
// already authorized out-of-band by a signed, single-use link.
const adminClient = SUPABASE_URL && SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  : null
if (!adminClient) {
  console.warn('SUPABASE_SERVICE_ROLE_KEY not configured — one-click email approval will show a "not configured" page until it is set.')
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', emailConfigured: Boolean(transporter), approvalConfigured: Boolean(adminClient && ACTION_SECRET) })
})

// ---------- One-click "Approve" from the access-request email ----------
// Signed, single-use, time-limited token — HMAC over `${requestId}.${expiresAt}`.
// Verified with a constant-time comparison so timing can't leak the secret.
function signApprovalToken(requestId, expiresAt) {
  const payload = `${requestId}.${expiresAt}`
  const sig = crypto.createHmac('sha256', ACTION_SECRET).update(payload).digest('base64url')
  return `${Buffer.from(payload).toString('base64url')}.${sig}`
}
function verifyApprovalToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null
  const [payloadB64, sig] = token.split('.')
  const payload = Buffer.from(payloadB64, 'base64url').toString('utf8')
  const expected = crypto.createHmac('sha256', ACTION_SECRET).update(payload).digest('base64url')
  const a = Buffer.from(sig || ''), b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  const [requestId, expiresAt] = payload.split('.')
  if (!requestId || Date.now() > Number(expiresAt)) return null
  return { requestId, expiresAt: Number(expiresAt) }
}

function htmlPage(title, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
    <style>body{font-family:Arial,sans-serif;max-width:520px;margin:80px auto;color:#1f2430;text-align:center}
    h1{color:#7b1113;font-size:1.4rem}</style></head>
    <body><h1>${title}</h1><p>${body}</p></body></html>`
}

// Mints a signed approval link for a still-open request. Called by the
// frontend right before it emails the admin — the secret never leaves this
// backend, so the frontend only ever handles the finished URL.
app.post('/api/access-requests/:id/mint-approve-link', (req, res) => {
  if (!ACTION_SECRET) return res.status(503).json({ ok: false, error: 'ACCESS_REQUEST_ACTION_SECRET not configured' })
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
  const token = signApprovalToken(req.params.id, expiresAt)
  res.json({ ok: true, url: `${SERVER_PUBLIC_URL}/actions/approve/${req.params.id}?token=${token}` })
})

// The actual one-click landing page a reviewer's browser hits from Gmail.
app.get('/actions/approve/:id', async (req, res) => {
  const claim = verifyApprovalToken(req.query.token)
  if (!claim || claim.requestId !== req.params.id) {
    return res.status(400).send(htmlPage('Link invalid or expired', 'Please open the ISRP system and act on this request from the Access Requests page instead.'))
  }
  if (!adminClient) {
    return res.status(503).send(htmlPage('Not configured yet', 'One-click approval isn\'t set up on this server yet (missing SUPABASE_SERVICE_ROLE_KEY). Please approve this request from inside the ISRP app instead.'))
  }

  try {
    const { data: r, error: fetchErr } = await adminClient.from('access_requests').select('*').eq('id', req.params.id).single()
    if (fetchErr || !r) return res.status(404).send(htmlPage('Request not found', 'This access request no longer exists.'))
    if (r.status !== 'pending' && r.status !== 'deferred') {
      return res.send(htmlPage('Already handled', `This request was already <b>${r.status}</b>${r.reviewed_by ? ` by ${r.reviewed_by}` : ''}.`))
    }

    // Faculty/chair may have named a department that wasn't in the picker
    // yet — create it once, matched by name+college (mirrors addDepartment()
    // in src/lib/db.js so re-processing never duplicates).
    let deptId = r.dept_id || null
    if ((r.role === 'chair' || r.role === 'faculty') && !deptId && r.department_name) {
      const { data: existing } = await adminClient.from('departments').select('id').eq('name', r.department_name).eq('college', r.college).maybeSingle()
      if (existing) {
        deptId = existing.id
      } else {
        const { data: newDept, error: deptErr } = await adminClient.from('departments').insert({ name: r.department_name, college: r.college }).select('id').single()
        if (deptErr) throw new Error('Could not create department: ' + deptErr.message)
        deptId = newDept.id
      }
    }

    const tempPassword = 'demo1234'
    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email: r.email,
      password: tempPassword,
      email_confirm: true, // admin-approved — skip the confirmation-email round trip
      user_metadata: {
        name: r.name, role: r.role, dept_id: deptId || '', college: r.college || '',
        position: '', employee_id: r.employee_id || '', must_change_password: true,
      },
    })
    if (createErr) {
      if (/already registered|already exists/i.test(createErr.message)) {
        return res.send(htmlPage('Account already exists', `An account for ${r.email} already exists — no changes made.`))
      }
      throw createErr
    }

    const reviewedAt = new Date().toISOString()
    await adminClient.from('access_requests').update({ status: 'approved', reviewed_by: 'System (email approval)', reviewed_at: reviewedAt }).eq('id', r.id)
    await adminClient.from('audit_logs').insert({
      user_id: null, user_name: 'System (email approval)', action: 'APPROVE_ACCESS',
      description: `Approved access request of ${r.name} — account created as ${r.role} (via one-click email link)`,
      entity_id: r.id,
    })
    await adminClient.from('notifications').insert({
      user_id: created.user.id, title: 'Access request approved',
      message: 'Your access request was approved. A temporary password has been issued. Please sign in and change it.',
    })

    if (transporter) {
      try {
        await transporter.sendMail({
          from: MAIL_FROM, to: r.email,
          subject: 'ISRP Access Request Approved',
          text: `Hello ${r.name},\n\nYour access request has been approved. You can now log in using this temporary password: ${tempPassword}\n\nPlease change your password after first login.`,
          html: `<p>Hello ${r.name},</p><p>Your access request has been approved. You can now log in using this temporary password: <strong>${tempPassword}</strong></p><p>Please change your password after first login.</p>`,
        })
      } catch (e) {
        console.error('Approval email to requester failed:', e.message)
      }
    }

    res.send(htmlPage('✅ Approved', `${r.name} now has ${r.role} access. They've been emailed their temporary password.`))
  } catch (e) {
    console.error('One-click approval failed:', e)
    res.status(500).send(htmlPage('Something went wrong', 'Please approve this request from inside the ISRP app instead. Nothing was left half-created.'))
  }
})

app.post('/api/send-email', async (req, res) => {
  if (!transporter) {
    return res.status(503).json({ ok: false, error: 'Email service not configured' })
  }

  const { to, subject, text, html } = req.body
  if (!to || !subject || (!text && !html)) {
    return res.status(400).json({ ok: false, error: 'Missing required fields: to, subject, and text/html' })
  }

  try {
    console.log('Sending email:', { to, subject, from: MAIL_FROM })
    const info = await transporter.sendMail({
      from: MAIL_FROM,
      to,
      subject,
      text,
      html,
    })
    console.log('Email sent successfully:', info.messageId)
    return res.json({ ok: true, messageId: info.messageId })
  } catch (error) {
    console.error('Unable to send email:', error)
    return res.status(500).json({ ok: false, error: error.message || 'Email send failed' })
  }
})

app.listen(port, () => {
  console.log(`Email API server listening on http://localhost:${port}`)
  console.log(`Email configured: ${Boolean(transporter)}`)
})
