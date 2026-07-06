import { stageInfo, ROLES } from '../../lib/workflow.js'

// What to actually do at each stage's action, shown under the banner so a
// reviewer doesn't have to guess what "endorse" or "qualify" means for
// their role.
const ACTION_HINTS = {
  endorse: "Review the applicant's documents and criteria below, then endorse to move it forward — or return it with a note if something needs fixing.",
  qualify: 'Check that all required documents are present and none are flagged, then mark the application Qualified to send it to CAPP for scoring.',
  score: 'Click "Validate & score items" to check each claimed item against its linked documents, adjust points if needed, then finalize the scores.',
  rank: 'Review the finalized CAPP scores below, then forward the application to the Board of Regents for approval.',
  approve: "Enter the BOR Resolution number and record the Board's approval to complete this promotion.",
}

export default function ActionBanner({
  action, app, user, scoring, onStartScoring, resNo, setResNo, advance,
  showReturn, setShowReturn, returnNote, setReturnNote, doReturn,
}) {
  if (!action) return null
  return (
    <div className="card card-pad mb no-print" style={{ borderLeft: '4px solid var(--maroon)' }}>
      <div className="between wrap">
        <div>
          <b>Action required — {ROLES[user.role]?.label}</b>
          <div className="muted" style={{ fontSize: '.88rem' }}>Stage: {stageInfo(app.stage).label}</div>
          {ACTION_HINTS[action.action] && <div style={{ fontSize: '.85rem', marginTop: '.35rem', maxWidth: 480 }}>{ACTION_HINTS[action.action]}</div>}
        </div>
        <div className="flex wrap">
          {action.action === 'score' && !scoring && (
            <button className="btn btn-outline" onClick={onStartScoring}>Validate & score items</button>
          )}
          {action.action === 'approve' && (
            <input style={{ width: 220 }} placeholder="BOR Resolution No." value={resNo} onChange={(e) => setResNo(e.target.value)} />
          )}
          <button className="btn btn-primary" onClick={advance}>{action.label}</button>
          {app.stage !== 'draft' && (
            <button className="btn btn-outline" style={{ color: 'var(--red)', borderColor: 'var(--red)' }} onClick={() => setShowReturn((s) => !s)}>Return</button>
          )}
        </div>
      </div>
      {showReturn && (
        <div className="mt">
          <textarea placeholder="Reason for returning to the applicant…" value={returnNote} onChange={(e) => setReturnNote(e.target.value)} />
          <button className="btn btn-danger btn-sm mt" onClick={doReturn}>Confirm return</button>
        </div>
      )}
    </div>
  )
}
