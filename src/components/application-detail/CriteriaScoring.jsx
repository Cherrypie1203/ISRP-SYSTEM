import { Badge } from '../ui.jsx'
import { fmt2 } from '../../lib/format.js'
import { EyeIcon, FileTextIcon, ArrowRightIcon } from '../Icons.jsx'

export default function CriteriaScoring({
  CRITERIA, app, draftCriteria, scoring, updScore, docsForItem, isOwner, canReview, advance, onCancelScoring,
}) {
  return (
    <div className="card mb">
      <div className="card-head">
        <h3>{scoring ? 'Evaluator Scoring — Validate Items' : 'ISRP Criteria & Validated Points'}</h3>
        {scoring && <Badge tone="blue">CAPP scoring mode</Badge>}
      </div>
      <div className="card-pad">
        {scoring && <div className="note" style={{ marginBottom: '1rem' }}>Review each item against the uploaded documents. Untick <b>Validated</b> to disqualify an item, or adjust the points. Points auto-recompute. Click <b>Finalize Scores</b> when done.</div>}
        {CRITERIA.map((c) => {
          const items = (scoring ? draftCriteria : app.criteria)[c.key]
          const sub = items.reduce((s, it) => s + (it.validated === false ? 0 : Number(it.points) || 0), 0)
          return (
            <div className="score-cat" key={c.key}>
              <div className="h" style={{ cursor: 'default' }}>
                <b>{c.code}. {c.name}</b>
                <span className="badge b-maroon">{fmt2(sub)} pts</span>
              </div>
              <div className="body">
                {items.length === 0 && <span className="muted" style={{ fontSize: '.85rem' }}>No items submitted.</span>}
                {items.map((it) => (
                  <div key={it.id} style={{ padding: '.5rem 0', borderBottom: '1px dashed var(--line)', opacity: it.validated === false ? .5 : 1 }}>
                    <div className="between">
                      <div style={{ flex: 1 }}>
                        <b style={{ fontSize: '.88rem' }}>{it.code && <span className="muted">[{it.code}] </span>}{it.description || '—'}</b>
                        {it.date && <small className="muted"> · {it.date}</small>}
                      </div>
                      {scoring ? (
                        <div className="flex">
                          <input type="number" step="0.0001" className="pts-in" value={it.points} onChange={(e) => updScore(c.key, it.id, { points: e.target.value })} />
                          <label className="flex" style={{ fontSize: '.78rem', margin: 0, fontWeight: 600 }}>
                            <input type="checkbox" style={{ width: 'auto' }} checked={it.validated !== false} onChange={(e) => updScore(c.key, it.id, { validated: e.target.checked })} /> Valid
                          </label>
                        </div>
                      ) : (
                        <span className="flex">
                          {it.validated === false && <Badge tone="red">Disqualified</Badge>}
                          <b>{fmt2(it.points)}</b>
                        </span>
                      )}
                    </div>
                    {(isOwner || canReview) && docsForItem(it.id).length > 0 && (
                      <div className="flex wrap" style={{ gap: '.4rem', marginTop: '.35rem' }}>
                        {docsForItem(it.id).map((d) => {
                          const fileUrl = d.fileUrl || d.publicUrl || d.file_url || d.public_url || d.dataUrl
                          const verified = d.is_verified || d.isVerified
                          const flaggedInvalid = d.is_verified === false || d.isVerified === false
                          return (
                            <span key={d.id} className="flex" style={{ gap: '.3rem', alignItems: 'center' }}>
                              {fileUrl ? (
                                <a className="btn btn-outline btn-sm" href={fileUrl} target="_blank" rel="noreferrer" title={`View ${d.name}`}><EyeIcon size={14} /> View {d.name}</a>
                              ) : (
                                <small className="muted"><FileTextIcon size={13} /> {d.name} (metadata only)</small>
                              )}
                              {verified && <Badge tone="green">Verified</Badge>}
                              {flaggedInvalid && <Badge tone="red">Flagged</Badge>}
                            </span>
                          )
                        })}
                      </div>
                    )}
                    {scoring && (
                      <input style={{ marginTop: '.35rem' }} placeholder="Evaluator remarks (optional)" value={it.remarks || ''} onChange={(e) => updScore(c.key, it.id, { remarks: e.target.value })} />
                    )}
                    {!scoring && it.remarks && <div className="muted" style={{ fontSize: '.8rem', marginTop: '.2rem' }}>Remark: {it.remarks}</div>}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
        {scoring && (
          <div className="flex mt">
            <button className="btn btn-success" onClick={advance}>Finalize Scores <ArrowRightIcon size={15} /> APC/USAPP</button>
            <button className="btn btn-ghost" onClick={onCancelScoring}>Cancel</button>
          </div>
        )}
      </div>
    </div>
  )
}
