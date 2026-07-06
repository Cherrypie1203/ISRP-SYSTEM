import express from 'express'
import cors from 'cors'
import nodemailer from 'nodemailer'
import dotenv from 'dotenv'

dotenv.config()

const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com'
const SMTP_PORT = Number(process.env.SMTP_PORT || 465)
const SMTP_USER = process.env.SMTP_USER
const SMTP_PASS = process.env.SMTP_PASS
const MAIL_FROM = process.env.MAIL_FROM || SMTP_USER || 'ISRP System <no-reply@example.com>'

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

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', emailConfigured: Boolean(transporter) })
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
