import { Progress } from '../ui.jsx'
import { fmt2, fmtPts, fmtDateTime } from '../../lib/format.js'

export default function EvaluationSummaryPanel({ app, ev }) {
  return (
    <div className="card card-pad mb">
      <h3 className="section-title">Evaluation Summary</h3>
      <div className="muted print-only">MSU–Marawi ISRP · {app.academicYear}</div>
      <div className="divider" />
      <table className="tbl" style={{ fontSize: '.85rem' }}>
        <thead><tr><th>Criterion</th>{ev.previousTotal > 0 && <th className="right">Prev</th>}<th className="right">Pts</th><th className="right">×W</th><th className="right">Wtd</th></tr></thead>
        <tbody>
          {ev.rows.map((r) => (
            <tr key={r.key}><td>{r.code}. {r.name.split(' /')[0]}</td>{ev.previousTotal > 0 && <td className="right">{fmt2(r.previous)}</td>}<td className="right">{fmt2(r.current)}</td><td className="right">{r.weight}</td><td className="right">{fmt2(r.weighted)}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="kv mt"><span className="k">Raw total (current)</span><span className="v">{fmtPts(ev.rawTotal)}</span></div>
      <div className="kv"><span className="k">Weighted total</span><span className="v">{fmt2(ev.weightedTotal)}</span></div>
      <div className="kv"><span className="k">Base points ({app.rankCategory})</span><span className="v">+ {ev.basePoints}</span></div>
      {ev.previousPoints > 0 && <div className="kv"><span className="k">Previous points (legacy)</span><span className="v">+ {fmt2(ev.previousPoints)}</span></div>}
      <div className="grand-total mt">
        <div className="between">
          <b>Grand Total</b>
          <span className="gt-num">{fmt2(ev.grandTotal)}</span>
        </div>
        <div className="mt" style={{ marginTop: '.55rem' }}>
          <Progress
            value={ev.grandTotal} max={ev.targetRankPoints} tone={ev.qualifies ? 'green' : 'gold'}
            label={ev.qualifies
              ? `Target for ${app.rankCategory} reached (${fmt2(ev.targetRankPoints)} pts needed)`
              : `You need ${fmt2(ev.targetRankPoints - ev.grandTotal)} more points for ${app.rankCategory} (${fmt2(ev.targetRankPoints)} required)`}
          />
        </div>
        {!ev.qualifies && (
          <div className="mt" style={{ marginTop: '.75rem' }}>
            <span className="badge b-required">Need {fmt2(ev.targetRankPoints - ev.grandTotal)} more points</span>
          </div>
        )}
      </div>
      <div className="divider" />
      <div className="center">
        <div className="muted" style={{ fontSize: '.8rem' }}>{app.stage === 'approved' ? 'Approved rank' : 'Computed rank'}</div>
        <div className="tag-rank" style={{ fontSize: '1.2rem' }}>{ev.resultingRank}</div>
        <div className={`badge ${ev.qualifies ? 'b-green' : 'b-amber'}`} style={{ marginTop: '.5rem' }}>
          {ev.qualifies ? `✓ Qualifies for ${app.rankCategory}` : `Keep going — ${fmt2(ev.targetRankPoints - ev.grandTotal)} pts to go`}
        </div>
      </div>
      {app.borResolution && (
        <div className="note mt" style={{ background: 'var(--green-bg)', borderColor: '#bfe6d2', color: 'var(--green)' }}>
          <b>{app.borResolution.number}</b><br />Approved {fmtDateTime(app.borResolution.date)}
        </div>
      )}
    </div>
  )
}
