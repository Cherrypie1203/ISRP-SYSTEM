import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { useToast } from '../lib/toast.jsx'
import Seal from '../components/Seal.jsx'
import { EyeIcon, EyeOffIcon } from '../components/Icons.jsx'

// Pure evaluator roles land straight on their review queue; faculty, admin,
// and dual roles (chair/dean) land on their dashboard.
const EVALUATOR_ROLES = ['ovcaa', 'capp', 'apc', 'bor']

export default function LoginPage() {
  const { login } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(false)
  const year = new Date().getFullYear()

  const submit = async (e) => {
    e.preventDefault()
    const r = await login(email.trim(), password)
    if (r.ok) {
      if (r.user.mustChangePassword) {
        toast.info ? toast.info('Welcome! Please set your own password to continue.') : toast.success('Welcome! Please set your own password to continue.')
        nav('/profile')
      } else {
        toast.success(`Welcome, ${r.user.name.split(' ')[0]}!`)
        // resume a deep link (e.g. an approve/reject link from the email)
        nav(loc.state?.from || (EVALUATOR_ROLES.includes(r.user.role) ? '/queue' : '/'))
      }
    } else toast.error(r.error)
  }

  return (
    <div className="auth-page">
      <img className="landing-bg" src="/campus-bg.jpg" alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      <div className="landing-overlay" />

      <div className="auth-card">
        <div className="center" style={{ marginTop: '-58px', marginBottom: '.4rem' }}>
          <Seal size={96} glow />
        </div>
        <h1 className="auth-title">MSU ISRP Digital Ranking and<br />Promotion Monitoring System</h1>
        <p className="center" style={{ color: 'var(--maroon)', fontSize: '.9rem', marginTop: '-.2rem' }}>Faculty Promotion &amp; Monitoring Portal</p>

        <form onSubmit={submit} style={{ marginTop: '1.2rem' }}>
          <div className="auth-fields">
            <div className="field">
              <label htmlFor="login-email">Email Address</label>
              <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your.email@msumarawi.edu.ph" required autoComplete="email" />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div style={{ position: 'relative' }}>
                <input id="login-password" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required autoComplete="current-password" />
                <button type="button" className="btn btn-ghost btn-sm" style={{ position: 'absolute', right: 4, top: 4 }} onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>{show ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}</button>
              </div>
            </div>
          </div>

          <div className="between" style={{ margin: '.9rem 0 1rem' }}>
            <label className="flex" style={{ margin: 0, fontWeight: 500, fontSize: '.85rem' }}>
              <input type="checkbox" style={{ width: 'auto' }} checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me
            </label>
            <a href="#" className="gold-link" onClick={(e) => { e.preventDefault(); toast.info('Please contact your system administrator to reset your password.') }}>Forgot Password?</a>
          </div>

          <button className="btn btn-gold btn-block" type="submit" style={{ padding: '.85em' }}>Log In</button>
          <div className="hint center" style={{ marginTop: '.55rem' }}>Your workspace is set automatically from the role assigned to your account.</div>
        </form>

        <div className="auth-divider"><span>Need access?</span></div>
        <button className="btn btn-request btn-block" onClick={() => nav('/request-access')}>Request Account Access</button>
        <div className="center" style={{ marginTop: '.9rem' }}>
          <a href="#" className="maroon-link" onClick={(e) => { e.preventDefault(); nav('/welcome') }}>← Back to Home</a>
        </div>
      </div>

      <div className="auth-foot">Mindanao State University – Main Campus · {year}</div>
    </div>
  )
}
