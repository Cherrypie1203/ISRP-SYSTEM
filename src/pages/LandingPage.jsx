import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { XIcon, EyeIcon, TargetIcon, ZapIcon, MailIcon, LandmarkIcon } from '../components/Icons.jsx'

const FEATURES = [
  { icon: <EyeIcon size={17} />, title: 'Transparent', text: 'See every step of your application.' },
  { icon: <TargetIcon size={17} />, title: 'Accurate', text: 'Official ISRP formulas, computed exactly.' },
  { icon: <ZapIcon size={17} />, title: 'Efficient', text: 'Real-time status at a glance.' },
]

export default function LandingPage() {
  const nav = useNavigate()
  const [about, setAbout] = useState(false)
  const [contact, setContact] = useState(false)
  const [sealOk, setSealOk] = useState(true)
  const year = new Date().getFullYear()

  return (
    <div className="landing">
      <img className="landing-bg" src="/campus-bg.jpg" alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      <div className="landing-overlay" />

      <div className="landing-inner">
        <div className="seal">
          {sealOk
            ? <img src="/msu-seal.webp" alt="MSU Seal" onError={() => setSealOk(false)} />
            : <span className="seal-fallback">MSU</span>}
        </div>

        <h1 className="landing-title">
          MSU ISRP Digital Ranking and<br />
          <span className="gold">Promotion Monitoring System</span>
        </h1>
        <p className="landing-sub">
          A transparent and efficient platform for faculty ranking and promotion.
        </p>

        <div className="landing-actions">
          <button className="btn btn-primary" onClick={() => nav('/login')}>Continue&nbsp;&nbsp;›</button>
        </div>

        <div className="landing-cards">
          {FEATURES.map((f) => (
            <div className="landing-card" key={f.title}>
              <div className="f-head"><span className="f-ico">{f.icon}</span><h3>{f.title}</h3></div>
              <p>{f.text}</p>
            </div>
          ))}
        </div>

        <div className="landing-foot">
          <div className="landing-foot-links">
            <a onClick={() => setAbout(true)}>About</a>
            <a onClick={() => setContact(true)}>Contact</a>
            <a onClick={() => nav('/learn-more')}>Learn More</a>
            <a onClick={() => nav('/mission-vision')}>Mission &amp; Vision</a>
          </div>
          Mindanao State University – Main Campus © {year}
        </div>
      </div>

      {about && (
        <div className="landing-modal" onClick={() => setAbout(false)}>
          <div className="landing-modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <div className="between">
              <h2 style={{ margin: 0 }}>About</h2>
              <button className="btn btn-ghost" onClick={() => setAbout(false)}><XIcon size={16} /></button>
            </div>
            <div className="divider" />
            <p style={{ marginTop: 0 }}>
              The <b>MSU-ISRP System</b> is a digital platform developed to ensure transparency, accuracy, and
              efficiency in faculty ranking and promotion across Mindanao State University. It supports data-driven
              evaluation and fair recognition of academic excellence.
            </p>
            <p className="muted" style={{ fontSize: '.86rem', marginBottom: 0 }}>
              Developed by MSU CICS student and faculty collaborators.
            </p>
          </div>
        </div>
      )}

      {contact && (
        <div className="landing-modal" onClick={() => setContact(false)}>
          <div className="landing-modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="between">
              <h2 style={{ margin: 0 }}>Contact</h2>
              <button className="btn btn-ghost" onClick={() => setContact(false)}><XIcon size={16} /></button>
            </div>
            <div className="divider" />
            <p style={{ margin: 0 }}>
              <MailIcon size={14} /> <a className="maroon-link" href="mailto:isrp.support@msumain.edu.ph">isrp.support@msumain.edu.ph</a><br />
              <LandmarkIcon size={14} /> MSU Main Campus, Office of the Vice Chancellor for Academic Affairs
            </p>
            <p style={{ marginBottom: 0 }}>
              <a className="maroon-link" href="mailto:isrp.support@msumain.edu.ph?subject=ISRP%20Issue%20Report">Report an issue →</a>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
