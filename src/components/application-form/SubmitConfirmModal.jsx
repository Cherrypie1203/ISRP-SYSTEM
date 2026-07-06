import { fmt2 } from '../../lib/format.js'

export default function SubmitConfirmModal({ rankCategory, academicYear, totalItems, documentsCount, grandTotal, onCancel, onConfirm }) {
  return (
    <div className="landing-modal" onClick={onCancel}>
      <div className="landing-modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <h2 style={{ marginTop: 0 }}>Submit for Endorsement?</h2>
        <p style={{ fontSize: '.92rem' }}>
          Your application for <b>{rankCategory}</b> ({academicYear}) will be routed to your
          Department/College for endorsement. You won't be able to edit it unless it is returned to you.
        </p>
        <div className="kv"><span className="k">Line items</span><span className="v">{totalItems}</span></div>
        <div className="kv"><span className="k">Documents</span><span className="v">{documentsCount}</span></div>
        <div className="kv"><span className="k">Projected Grand Total</span><span className="v tag-rank">{fmt2(grandTotal)} pts</span></div>
        <div className="flex mt" style={{ justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="btn btn-gold" onClick={onConfirm}>Yes, submit</button>
        </div>
      </div>
    </div>
  )
}
