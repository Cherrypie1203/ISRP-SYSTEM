import { stageInfo, ROLES } from '../../lib/workflow.js'
import { fmtDateTime } from '../../lib/format.js'

export default function WorkflowHistoryPanel({ app }) {
  return (
    <div className="card card-pad">
      <h3>Workflow History</h3>
      <div className="divider" />
      <ul className="timeline">
        {[...(app.history || [])].reverse().map((h) => (
          <li key={h.id}>
            <span className="tdot" />
            <b>{stageInfo(h.stage).label}</b>
            <div style={{ fontSize: '.85rem' }}>{h.note}</div>
            <div className="tm">{h.actor} · {ROLES[h.role]?.short || ''} · {fmtDateTime(h.at)}</div>
          </li>
        ))}
      </ul>
    </div>
  )
}
