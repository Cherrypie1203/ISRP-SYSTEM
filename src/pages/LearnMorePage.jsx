import { useNavigate } from 'react-router-dom'
import Seal from '../components/Seal.jsx'
import { EyeIcon, TargetIcon, ZapIcon, CheckIcon } from '../components/Icons.jsx'

const FEATURES = [
  {
    icon: <EyeIcon size={18} />, title: 'Transparency',
    text: 'Faculty see the status of their application at every stage. Each credential is evaluated on record, with remarks visible to the applicant. Nothing happens behind closed doors.',
  },
  {
    icon: <TargetIcon size={18} />, title: 'Accuracy',
    text: 'The system computes scores using the official ISRP tables — seven criteria, weighted by rank, down to the last decimal. The same rules apply to every applicant, every time.',
  },
  {
    icon: <ZapIcon size={18} />, title: 'Efficiency',
    text: 'Applications route automatically from one reviewing office to the next. Evaluators work from complete digital records. Decisions that once took months of paper handling now move in days.',
  },
]

const STEPS = [
  ['Apply', 'A faculty member submits credentials under the seven ISRP criteria: Educational Attainment, Work Experience, Productivity, Teaching Efficiency, Professional Growth, Institutional Services, and Extension Services.'],
  ['Endorse', 'The Department and College review and endorse the application.'],
  ['Evaluate', 'The Campus Academic Promotion Panel (CAPP) validates each credential and assigns points per the ISRP tables.'],
  ['Review', 'The Academic Planning Committee — and, for senior ranks, the University System panel — reviews the evaluation.'],
  ['Approve', 'The Board of Regents confirms the promotion. The new rank takes effect on record.'],
]

const MISSION = [
  ['Develop', ' competent, morally upright, and socially responsible', ' professionals'],
  ['Generate', ' cutting-edge research', ''],
  ['Promote', ' peace and cultural understanding', ''],
  ['Deliver', ' responsive and inclusive', ' extension services'],
]

export default function LearnMorePage() {
  const nav = useNavigate()
  const year = new Date().getFullYear()

  return (
    <div className="landing" style={{ alignItems: 'flex-start' }}>
      <img className="landing-bg" src="/campus-bg.jpg" alt="" onError={(e) => { e.currentTarget.style.display = 'none' }} />
      <div className="landing-overlay" />

      <div className="lm-page">
        <Seal size={88} />
        <h1 className="landing-title" style={{ fontSize: '2.2rem', marginTop: '.9rem' }}>
          Learn More: <span className="gold">The MSU-ISRP System</span>
        </h1>

        <div className="lm-card">
          <h2>Introduction</h2>
          <p>
            The <b>Integrated Scheme for Ranking and Promotion (ISRP)</b> is Mindanao State University's merit-based
            framework for evaluating faculty. It defines how qualifications, service, and scholarly work translate
            into academic rank.
          </p>
          <p>
            The MSU-ISRP System brings this framework online. Every application, evaluation, and decision now moves
            through one secure platform — replacing paper forms and manual spreadsheets with a process the whole
            university can trust.
          </p>

          <h2>Key Features</h2>
          <div className="lm-feat">
            {FEATURES.map((f) => (
              <div className="cell" key={f.title}>
                <div className="f-head"><span className="f-ico">{f.icon}</span><h3>{f.title}</h3></div>
                <p>{f.text}</p>
              </div>
            ))}
          </div>

          <h2>Benefits</h2>
          <p>
            <b>For Faculty.</b> Submit applications and supporting documents online. Track progress in real time.
            See exactly how your score is computed — and what you need for the next rank.
          </p>
          <p>
            <b>For Administration.</b> Evaluate credentials against the official point tables with built-in
            validation. Generate summary reports instantly. Maintain a complete, auditable record of every
            promotion cycle.
          </p>

          <h2>How It Works</h2>
          <ol className="lm-steps">
            {STEPS.map(([title, text], i) => (
              <li key={title}>
                <span className="lm-step-num">{i + 1}</span>
                <span><b>{title}.</b> {text}</span>
              </li>
            ))}
          </ol>
          <p className="muted" style={{ fontSize: '.9rem' }}>
            Points are weighted by the rank applied for, added to base points, and matched against the official
            rank scheme — automatically.
          </p>

          <h2>Our Mission &amp; Vision</h2>
          <p style={{ margin: '.2rem 0 .6rem' }}>
            <b>Vision.</b> To become a <b>premier and globally recognized university</b> committed to excellence in
            instruction, research, and community service.
          </p>
          <ul className="lm-mission">
            {MISSION.map((m, i) => (
              <li key={i}>
                <span className="lm-check"><CheckIcon size={13} /></span>
                <span>{m[0]}<b>{m[1]}</b>{m[2]}</span>
              </li>
            ))}
          </ul>

          <h2>Questions?</h2>
          <p style={{ marginBottom: 0 }}>
            Contact the ISRP support team at{' '}
            <a className="maroon-link" href="mailto:isrp.support@msumain.edu.ph">isrp.support@msumain.edu.ph</a>.
            For account requests, contact your College Dean's office or the OVCAA.
          </p>
        </div>

        <div className="landing-actions" style={{ marginTop: '1.8rem', marginBottom: '1.4rem' }}>
          <button className="btn btn-gold" onClick={() => nav('/login')}>Proceed to Login&nbsp;&nbsp;›</button>
          <button className="btn landing-outline" onClick={() => nav('/welcome')}>‹&nbsp;&nbsp;Back to Home</button>
        </div>

        <div style={{ color: '#ffffffaa', fontSize: '.85rem' }}>Mindanao State University – Main Campus © {year}</div>
      </div>
    </div>
  )
}
