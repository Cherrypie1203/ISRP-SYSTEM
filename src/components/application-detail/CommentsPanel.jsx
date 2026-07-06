import { ROLES } from '../../lib/workflow.js'
import { fmtDateTime } from '../../lib/format.js'

export default function CommentsPanel({ app, canComment, comment, setComment, addComment }) {
  return (
    <div className="card">
      <div className="card-head"><h3>Evaluator Comments</h3></div>
      <div className="card-pad">
        {(app.evaluatorComments || []).length === 0 && <span className="muted" style={{ fontSize: '.85rem' }}>⏳ Awaiting evaluator feedback — comments will appear here as your application is reviewed.</span>}
        {(app.evaluatorComments || []).map((c) => (
          <div key={c.id} style={{ padding: '.6rem 0', borderBottom: '1px solid var(--line)' }}>
            <div className="between"><b style={{ fontSize: '.88rem' }}>{c.by}</b><small className="muted">{ROLES[c.role]?.short} · {fmtDateTime(c.at)}</small></div>
            <div style={{ fontSize: '.9rem' }}>{c.text}</div>
          </div>
        ))}
        {canComment && (
          <div className="mt no-print">
            <textarea placeholder="Add a comment…" value={comment} onChange={(e) => setComment(e.target.value)} />
            <button className="btn btn-outline btn-sm mt" onClick={addComment}>Add comment</button>
          </div>
        )}
      </div>
    </div>
  )
}
