import { Progress } from '../ui.jsx'
import { fmt2 } from '../../lib/format.js'
import { CheckIcon, SaveIcon } from '../Icons.jsx'

export default function ScorePreviewPanel({ ev, rankCategory, isDraft, autoSavedAt, onSubmit, onSaveDraft }) {
  return (
    <div className="sticky-panel" style={{ position: 'sticky', top: 76 }}>
      <div className="card card-pad">
        <h3 className="section-title">Projected ISRP Score</h3>
        <div className="hint">Live preview using the official weight table for <b>{rankCategory}</b>.</div>
        <div className="divider" />
        {ev.rows.map((r) => (
          <div className="kv" key={r.key}>
            <span className="k">{r.code}. {r.name.split(' /')[0]} <small>{r.previous > 0 ? `(${fmt2(r.previous)} prev + ${fmt2(r.current)})` : ''} × {r.weight}</small></span>
            <span className="v">{fmt2(r.weighted)}</span>
          </div>
        ))}
        <div className="kv"><span className="k"><b>Weighted total</b></span><span className="v"><b>{fmt2(ev.weightedTotal)}</b></span></div>
        <div className="kv"><span className="k">Base points ({rankCategory})</span><span className="v">+ {ev.basePoints}</span></div>
        {ev.previousPoints > 0 && <div className="kv"><span className="k">Previous points (legacy)</span><span className="v">+ {fmt2(ev.previousPoints)}</span></div>}
        <div className="kv" style={{ fontSize: '1.05rem' }}><span className="k"><b>Grand Total</b></span><span className="v"><span className="badge b-total">{fmt2(ev.grandTotal)} pts</span></span></div>
        <div className="mt" style={{ marginTop: '.7rem' }}>
          <Progress
            value={ev.grandTotal} max={ev.targetRankPoints} tone={ev.qualifies ? 'green' : 'gold'}
            label={ev.qualifies
              ? `Target reached — ${fmt2(ev.targetRankPoints)} pts needed for ${rankCategory}`
              : `You need ${fmt2(ev.targetRankPoints - ev.grandTotal)} more points (${fmt2(ev.targetRankPoints)} required)`}
          />
        </div>
        <div className="divider" />
        <div className="center">
          <div className="muted" style={{ fontSize: '.8rem' }}>Projected rank</div>
          <div className="tag-rank" style={{ fontSize: '1.15rem' }}>{ev.resultingRank}</div>
          <div className={`badge ${ev.qualifies ? 'b-green' : 'b-required'}`} style={{ marginTop: '.5rem' }}>
            {ev.qualifies ? <><CheckIcon size={12} /> Qualifies for {rankCategory}</> : `Needs ${fmt2(ev.targetRankPoints - ev.grandTotal)} more pts`}
          </div>
        </div>
      </div>

      <div className="card card-pad mt">
        <button className="btn btn-gold btn-block" onClick={onSubmit}>Submit for Endorsement</button>
        <button className="btn btn-outline btn-block mt" onClick={onSaveDraft}>Save as Draft</button>
        <div className="hint center" style={{ marginTop: '.6rem' }}>
          Submitting routes the application to your Department/College.
          {isDraft && (
            <><br />{autoSavedAt
              ? <><SaveIcon size={13} /> Draft auto-saved at {autoSavedAt.toLocaleTimeString()}</>
              : 'Auto-save is on — changes save 2 s after you stop typing.'}</>
          )}
        </div>
      </div>
    </div>
  )
}
