import { Link } from 'react-router-dom'
import { getApplicationsByFaculty } from '../../lib/db.js'
import { stageInfo, ROLES } from '../../lib/workflow.js'
import { computeEvaluation, nextRankTarget } from '../../lib/scoring.js'
import { Stat, Empty, Stepper, Avatar, Progress } from '../ui.jsx'
import { fmtDate, fmt2 } from '../../lib/format.js'
import { PrinterIcon, PlusIcon, SendIcon, AwardIcon, FolderIcon, GraduationIcon, CheckIcon } from '../Icons.jsx'

export default function FacultyDash({ user }) {
  const apps = getApplicationsByFaculty(user.id)
  const active = apps.filter((a) => !['approved', 'rejected'].includes(a.stage))
  const approved = apps.filter((a) => a.stage === 'approved')
  // Most recently updated application that is moving through the workflow
  const current = [...apps]
    .filter((a) => !['approved', 'rejected'].includes(a.stage))
    .sort((a, b) => (b.submittedAt || b.createdAt || '').localeCompare(a.submittedAt || a.createdAt || ''))[0]

  // Application to break down on the dashboard: the active one if there is
  // one, otherwise the most recent (e.g. an already-approved application).
  const focus = current
    || [...apps].sort((a, b) => (b.submittedAt || b.createdAt || '').localeCompare(a.submittedAt || a.createdAt || ''))[0]
    || null
  const ev = focus ? computeEvaluation(focus) : null
  const maxWeighted = ev ? Math.max(1, ...ev.rows.map((r) => r.weighted)) : 1
  // The next rank up + points still needed — powers the motivational
  // "milestone" banner so faculty always see what promotion is next.
  const next = ev ? nextRankTarget(ev.grandTotal) : null

  return (
    <>
      <div className="page-head">
        <div className="flex" style={{ alignItems: 'flex-start' }}>
          <Avatar user={user} size={52} />
          <div>
            <h1 className="page-title">Welcome, {user.name.split(' ')[0]}</h1>
            <div className="sub">{user.position} · {ROLES.faculty.label}</div>
          </div>
        </div>
        <div className="flex wrap no-print">
          <button className="btn btn-outline" onClick={() => window.print()} title="Print or save your records as PDF"><PrinterIcon /> Export / Print</button>
          <Link className="btn btn-gold" to="/applications/new"><PlusIcon size={16} /> New Promotion Application</Link>
        </div>
      </div>

      {/* Motivational milestone banner: current computed rank → the next
          rank up, and exactly how many ISRP points are still needed to get
          there (with a progress bar filling within the current→next band). */}
      {ev && next ? (
        <div className="card card-pad mb">
          <div className="between wrap" style={{ gap: '1rem', alignItems: 'flex-start' }}>
            <div>
              <div className="muted" style={{ fontSize: '.72rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase' }}>Your next milestone</div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: '.25rem', lineHeight: 1.15 }}>
                {ev.resultingRank} <span className="muted" style={{ fontWeight: 600 }}>→</span> <span style={{ color: 'var(--maroon)' }}>{next.nextRank}</span>
              </div>
              <div style={{ fontSize: '.95rem', marginTop: '.3rem' }}>
                {next.pointsToNext > 0
                  ? <>Just <b style={{ color: 'var(--maroon)' }}>{fmt2(next.pointsToNext)} more points</b> to your next promotion. Keep going!</>
                  : <>You've reached the points for <b>{next.nextRank}</b> — prepare your documents to make it official.</>}
              </div>
            </div>
            <div style={{ textAlign: 'right', flex: 'none' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1, color: 'var(--maroon)' }}>{fmt2(ev.grandTotal)}</div>
              <div className="muted" style={{ fontSize: '.75rem' }}>your ISRP points</div>
            </div>
          </div>
          <div style={{ marginTop: '.85rem' }}>
            <Progress
              value={ev.grandTotal - next.floorPoints}
              max={Math.max(1, next.targetPoints - next.floorPoints)}
              tone="gold"
              label={`${fmt2(ev.grandTotal)} / ${fmt2(next.targetPoints)} pts toward ${next.nextRank}`}
            />
          </div>
        </div>
      ) : ev && !next ? (
        <div className="card card-pad mb">
          <div className="muted" style={{ fontSize: '.72rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase' }}>Your next milestone</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '.25rem' }}><GraduationIcon size={22} /> You've reached the top rank — {ev.resultingRank}!</div>
          <div className="muted" style={{ marginTop: '.2rem' }}>Outstanding work. Maintain your record and help mentor others toward promotion.</div>
        </div>
      ) : (
        <div className="card card-pad mb">
          <div className="muted" style={{ fontSize: '.72rem', fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase' }}>Your next milestone</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '.25rem' }}>Start your journey to promotion</div>
          <div className="muted" style={{ marginTop: '.2rem' }}>Create your first application to see exactly how many ISRP points you need for your next rank.</div>
          <Link className="btn btn-gold" to="/applications/new" style={{ marginTop: '.7rem' }}>Start an application →</Link>
        </div>
      )}

      <div className="stats">
        <Stat label="Active applications" value={active.length} icon={<SendIcon />} tone="amber" accent />
        <Stat label="Approved promotions" value={approved.length} icon={<AwardIcon size={18} />} tone="green" />
        <Stat label="Total applications" value={apps.length} icon={<FolderIcon />} tone="blue" />
      </div>

      {current && (
        <div className="card mb">
          <div className="card-head">
            <h2>Promotion Progress — {current.rankCategory}</h2>
            <Link to={`/applications/${current.id}`} className="btn btn-outline btn-sm no-print">Open →</Link>
          </div>
          <div className="card-pad" style={{ paddingTop: '.6rem' }}>
            <Stepper stage={current.stage} />
            <div className="muted" style={{ fontSize: '.83rem' }}>
              Currently at: <b>{stageInfo(current.stage).label}</b>
              {current.submittedAt && <> · submitted {fmtDate(current.submittedAt)}</>}
            </div>
          </div>
        </div>
      )}

      {/* Replaces the old "My Applications" table (which duplicated the
          sidebar's My Applications page) with a per-criterion ISRP score
          breakdown of the applicant's active (or most recent) application —
          more useful use of the dashboard space. The full list still lives
          on the My Applications page. */}
      {focus && ev ? (
        <div className="card">
          <div className="card-head">
            <h2>ISRP Score Breakdown — {focus.rankCategory}</h2>
            <Link to={`/applications/${focus.id}`} className="btn btn-outline btn-sm no-print">Open →</Link>
          </div>
          <div className="card-pad">
            <div className="muted" style={{ fontSize: '.83rem', marginBottom: '.7rem' }}>
              Weighted points per criterion for your {focus.stage === 'approved' ? 'approved' : 'current'} application · {focus.academicYear}
            </div>
            {ev.rows.map((r) => {
              const pct = Math.max(3, (r.weighted / maxWeighted) * 100)
              return (
                <div className="hbar-row" key={r.key} title={`${r.name}: ${fmt2(r.weighted)} weighted pts`}>
                  <span className="lbl">{r.code}. {r.name.split(' /')[0]}</span>
                  <span className="track"><span className="fill f-gold" style={{ width: pct + '%' }} /></span>
                  <span className="n" style={{ width: 52 }}>{fmt2(r.weighted)}</span>
                </div>
              )
            })}
            <div className="divider" />
            <div className="kv"><span className="k">Grand total</span><span className="v">{fmt2(ev.grandTotal)} pts</span></div>
            <div className="kv"><span className="k">Target for {focus.rankCategory}</span><span className="v">{fmt2(ev.targetRankPoints)} pts</span></div>
            <div style={{ marginTop: '.7rem' }}>
              <Progress
                value={ev.grandTotal} max={ev.targetRankPoints} tone={ev.qualifies ? 'green' : 'gold'}
                label={ev.qualifies
                  ? `✓ Qualifies — computed rank: ${ev.resultingRank}`
                  : `${fmt2(Math.max(0, ev.targetRankPoints - ev.grandTotal))} pts to reach ${focus.rankCategory}`}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-head"><h2>ISRP Score Breakdown</h2></div>
          <Empty icon={<FolderIcon size={36} />} title="No applications yet"><Link to="/applications/new">Start your first promotion application →</Link></Empty>
        </div>
      )}
    </>
  )
}
