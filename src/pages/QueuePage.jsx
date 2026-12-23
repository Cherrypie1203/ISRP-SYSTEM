import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { getApplications, getDepartmentById, getUserCollege } from '../lib/db.js'
import { availableAction, scopeFilter, ROLES } from '../lib/workflow.js'
import { computeEvaluation } from '../lib/scoring.js'
import { StageBadge, Empty, Badge } from '../components/ui.jsx'
import { fmtDate, fmt2 } from '../lib/format.js'
import { FlagIcon, SearchIcon, PartyIcon } from '../components/Icons.jsx'

// Quick verification/flag summary for a document list, so a reviewer can
// see completeness at a glance before opening the application.
function docStatus(documents) {
  const docs = documents || []
  if (docs.length === 0) return <span className="muted" style={{ fontSize: '.8rem' }}>No documents</span>
  const flagged = docs.filter((d) => (d.is_verified ?? d.isVerified) === false).length
  const verified = docs.filter((d) => (d.is_verified ?? d.isVerified) === true).length
  return (
    <div className="flex wrap" style={{ gap: '.3rem' }}>
      <small className="muted">{docs.length} file{docs.length !== 1 ? 's' : ''}</small>
      {verified > 0 && <Badge tone="green">{verified} verified</Badge>}
      {flagged > 0 && <Badge tone="red"><FlagIcon size={11} /> {flagged} flagged</Badge>}
    </div>
  )
}

const TITLES = {
  chair: 'Department Endorsement Queue', dean: 'College Endorsement Queue',
  ovcaa: 'Completeness Check Queue', capp: 'Scoring Queue',
  apc: 'Ranking Queue', bor: 'Applications for BOR Approval',
}

// One-line reminder of what "Review"/"Endorse"/etc. actually involves for
// this role, so the queue reads as a to-do list rather than just a table.
const QUEUE_HINTS = {
  chair: 'Open an application to check its documents, then endorse it to the College Dean or return it for revision.',
  dean: 'Open an application to check its documents, then endorse it to OVCAA or return it for revision.',
  ovcaa: 'Open an application to flag any missing or invalid documents, then mark it Qualified to send it to CAPP.',
  capp: 'Open an application to validate each claimed item against its linked documents and finalize its scores.',
  apc: 'Open an application to review its finalized scores, then forward it to the Board of Regents.',
  bor: 'Open an application to record the Board of Regents approval and complete the promotion.',
}

export default function QueuePage() {
  const { user } = useAuth()
  const college = getUserCollege(user)
  const [query, setQuery] = useState('')
  const baseQueue = getApplications()
    .filter((a) => availableAction(a.stage, user.role))
    .filter(scopeFilter(user, college))
    .filter((a) => a.facultyId !== user.id) // never review your own application
  const q = query.trim().toLowerCase()
  const queue = q
    ? baseQueue.filter((a) => [a.facultyName, a.college, a.rankCategory, a.employeeId, a.currentRank]
        .some((v) => String(v || '').toLowerCase().includes(q)))
    : baseQueue

  const scopeName = user.role === 'chair'
    ? getDepartmentById(user.deptId)?.name
    : user.role === 'dean' ? college : null

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{TITLES[user.role] || 'Work Queue'}</h1>
          <div className="sub">
            {queue.length} application{queue.length !== 1 ? 's' : ''} awaiting your action as {ROLES[user.role]?.short}
            {scopeName && <> · scope: <b>{scopeName}</b></>}
          </div>
        </div>
      </div>

      {baseQueue.length > 0 && (
        <div className="toolbar">
          <div className="searchbox">
            <span className="s-ico" aria-hidden="true"><SearchIcon size={15} /></span>
            <input
              type="search" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Search applicant, college, rank…" aria-label="Search the queue"
            />
          </div>
        </div>
      )}

      <div className="card">
        {queue.length === 0 ? (
          <Empty icon={q ? <SearchIcon size={36} /> : <PartyIcon />} title={q ? 'No matches' : 'Nothing in your queue'}>
            {q ? `Nothing matches “${query}”.` : 'No applications are currently waiting for your action.'}
          </Empty>
        ) : (
          <>
            {QUEUE_HINTS[user.role] && (
              <div className="note note-info" style={{ margin: '1rem 1rem 0' }}>{QUEUE_HINTS[user.role]}</div>
            )}
            <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Applicant</th><th>College / Dept</th><th>Applying for</th><th>Stage</th><th>Documents</th><th>Computed</th><th></th></tr></thead>
              <tbody>
                {queue.map((a) => {
                  const ev = computeEvaluation(a)
                  const act = availableAction(a.stage, user.role)
                  return (
                    <tr key={a.id}>
                      <td><b>{a.facultyName}</b><br /><small>{a.employeeId} · {a.currentRank}</small></td>
                      <td><small>{a.college}</small></td>
                      <td><b>{a.rankCategory}</b></td>
                      <td><StageBadge stage={a.stage} /></td>
                      <td>{docStatus(a.documents)}</td>
                      <td>{fmt2(ev.grandTotal)} pts<br /><small className="tag-rank">{ev.resultingRank}</small></td>
                      <td className="right"><Link to={`/applications/${a.id}`} className="btn btn-primary btn-sm">{act?.label?.split('→')[0].trim() || 'Review'}</Link></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>
    </>
  )
}
