import { useNavigate } from 'react-router-dom'
import Seal from '../components/Seal.jsx'
import { EyeIcon, TargetIcon, CheckIcon, AwardIcon } from '../components/Icons.jsx'

const MISSION = [
  ['Develop', ' competent, morally upright, and socially responsible', ' professionals'],
  ['Generate', ' cutting-edge research', ''],
  ['Promote', ' peace and cultural understanding', ''],
  ['Deliver', ' responsive and inclusive', ' extension services'],
]

export default function MissionVisionPage() {
  const nav = useNavigate()
  const year = new Date().getFullYear()
  return (
    <div className="landing">
      <img className="landing-bg" src="/campus-bg.jpg" alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      <div className="landing-overlay" />
      <img className="mv-watermark" src="/msu-seal.webp" alt="" aria-hidden="true" onError={(e) => { e.currentTarget.style.display = 'none' }} />

      <div className="landing-inner" style={{ maxWidth: 1180 }}>
        <Seal size={104} />
        <h1 className="landing-title" style={{ fontSize: '2.6rem', marginTop: '1.2rem' }}>Our Mission &amp; Vision</h1>
        <p className="gold" style={{ fontWeight: 700, fontSize: '1.05rem', marginTop: '-.4rem' }}>Mindanao State University – Main Campus</p>

        <div className="mv-grid">
          <div className="mv-card">
            <div className="mv-head"><span className="mv-ico"><EyeIcon size={22} /></span><h2>Vision</h2></div>
            <div className="mv-body">
              To become a <b>premier and globally recognized university</b> committed to excellence in
              instruction, research, and community service.
            </div>
          </div>
          <div className="mv-card">
            <div className="mv-head"><span className="mv-ico"><TargetIcon size={22} /></span><h2>Mission</h2></div>
            <div className="mv-body">
              <ul className="mv-list">
                {MISSION.map((m, i) => (
                  <li key={i}><span className="mv-spark"><CheckIcon size={13} /></span><span>{m[0]}<b>{m[1]}</b>{m[2]}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="landing-actions" style={{ marginTop: '2.2rem' }}>
          <button className="btn btn-gold" onClick={() => nav('/login')}>Proceed to Login&nbsp;&nbsp;›</button>
          <button className="btn landing-outline" onClick={() => nav('/welcome')}>‹&nbsp;&nbsp;Back to Landing Page</button>
        </div>

        <div className="landing-foot flex" style={{ justifyContent: 'center', gap: '.4rem' }}><AwardIcon size={14} /> Mindanao State University – Main Campus © {year}</div>
      </div>
    </div>
  )
}
