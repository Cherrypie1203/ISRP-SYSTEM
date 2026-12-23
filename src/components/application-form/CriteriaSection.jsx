import { CRITERION_GUIDE } from '../../data/isrpConfig.js'
import { fmt2 } from '../../lib/format.js'
import { ChevronUpIcon, ChevronDownIcon, XIcon, AlertIcon, PlusIcon } from '../Icons.jsx'

export default function CriteriaSection({ CRITERIA, form, open, setOpen, totalItems, attemptedSubmit, itemIssues, addItem, updItem, delItem }) {
  return (
    <div className="card card-pad mb">
      <div className="between">
        <h3>ISRP Criteria — Supporting Records</h3>
        <small className="muted">{totalItems} item{totalItems !== 1 ? 's' : ''}</small>
      </div>
      <div className="note note-info" style={{ margin: '.6rem 0 1rem' }}>
        Add a line item for each accomplishment. Enter your <b>claimed points</b> per the ISRP form — evaluators will
        validate them against your uploaded documents before the final score is computed.
      </div>

      {CRITERIA.map((c) => {
        const items = form.criteria[c.key]
        const sub = items.reduce((s, it) => s + (Number(it.points) || 0), 0)
        const guide = CRITERION_GUIDE[c.key]
        const isOpen = open === c.key
        return (
          <div className="score-cat" key={c.key}>
            <div className="h" onClick={() => setOpen(isOpen ? '' : c.key)} title={guide.blurb}>
              <b>{c.code}. {c.name} <span className="muted" style={{ cursor: 'help', fontWeight: 400 }} title={guide.blurb}>ⓘ</span></b>
              <span className="flex">
                <span className="badge b-maroon">{fmt2(sub)} pts</span>
                <span className="muted">{isOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}</span>
              </span>
            </div>
            {isOpen && (
              <div className="body">
                <div className="hint" style={{ marginBottom: '.6rem' }}>{guide.blurb}</div>
                {items.length === 0 && <div className="muted" style={{ fontSize: '.85rem', marginBottom: '.5rem' }}>No items yet.</div>}
                {items.map((it) => {
                  const itemError = attemptedSubmit ? itemIssues[it.id] : null
                  const hasDoc = form.documents.some((d) => d.itemId === it.id)
                  const showMissingDoc = Number(it.points) > 0 && !hasDoc
                  return (
                    <div key={it.id}>
                      <div className="line-item" style={itemError ? { borderColor: 'var(--red)' } : undefined}>
                        <div style={{ width: 84, flex: 'none' }}>
                          <label style={{ fontSize: '.72rem' }}>Code</label>
                          <input value={it.code} onChange={(e) => updItem(c.key, it.id, { code: e.target.value })} placeholder="e.g. 3A2-a" />
                        </div>
                        <div className="grow">
                          <label style={{ fontSize: '.72rem' }}>Description <span className="req">*</span></label>
                          <input value={it.description} onChange={(e) => updItem(c.key, it.id, { description: e.target.value })} placeholder="Describe the accomplishment" style={itemError && !it.description?.trim() ? { borderColor: 'var(--red)' } : undefined} />
                        </div>
                        <div style={{ width: 120, flex: 'none' }}>
                          <label style={{ fontSize: '.72rem' }}>Date</label>
                          <input value={it.date} onChange={(e) => updItem(c.key, it.id, { date: e.target.value })} placeholder="2024" />
                        </div>
                        <div className="pts-in">
                          <label style={{ fontSize: '.72rem' }}>Points <span className="req">*</span></label>
                          <input type="number" step="0.0001" value={it.points} onChange={(e) => updItem(c.key, it.id, { points: e.target.value })} placeholder="0" style={itemError && !(Number(it.points) > 0) ? { borderColor: 'var(--red)' } : undefined} />
                        </div>
                        <button className="btn btn-ghost btn-sm" title="Remove" onClick={() => delItem(c.key, it.id)} style={{ color: 'var(--red)' }} aria-label="Remove item"><XIcon size={15} /></button>
                      </div>
                      {itemError && <div className="note note-danger" style={{ marginTop: '.3rem', fontSize: '.8rem' }}>{itemError}</div>}
                      {!itemError && showMissingDoc && (
                        <div className="note note-warning" style={{ marginTop: '.3rem', fontSize: '.8rem' }}>
                          <AlertIcon size={14} /> No supporting document linked to this item yet — attach one below and select it under "Link to accomplishment".
                        </div>
                      )}
                    </div>
                  )
                })}
                <button className="btn btn-outline btn-sm mt" onClick={() => addItem(c.key)}><PlusIcon size={15} /> Add item</button>
                <details style={{ marginTop: '.6rem' }}>
                  <summary className="muted" style={{ fontSize: '.8rem', cursor: 'pointer' }}>Common items for this criterion</summary>
                  <ul className="muted" style={{ fontSize: '.8rem', margin: '.4rem 0 0' }}>
                    {guide.items.map((g, i) => <li key={i}>{g}</li>)}
                  </ul>
                </details>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
