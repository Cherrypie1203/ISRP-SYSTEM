import { useState } from 'react'
import { fmt2 } from '../../lib/format.js'

export default function SubmitConfirmModal({ rankCategory, academicYear, totalItems, documentsCount, grandTotal, onCancel, onConfirm }) {
  // RA 10173 (Data Privacy Act) consent is required before submission (FR-2.9).
  const [consent, setConsent] = useState(false)
  return (
    <div className="landing-modal" onClick={onCancel}>
      <div className="landing-modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <h2 style={{ marginTop: 0 }}>Submit for Endorsement?</h2>
        <p style={{ fontSize: '.92rem' }}>
          Your application for <b>{rankCategory}</b> ({academicYear}) will be routed to your
          Department/College for endorsement. You won't be able to edit it unless it is returned to you.
        </p>
        <div className="kv"><span className="k">Line items</span><span className="v">{totalItems}</span></div>
        <div className="kv"><span className="k">Documents</span><span className="v">{documentsCount}</span></div>
        <div className="kv"><span className="k">Projected Grand Total</span><span className="v tag-rank">{fmt2(grandTotal)} pts</span></div>

        <label className="note" style={{ display: 'flex', gap: '.6rem', alignItems: 'flex-start', marginTop: '1rem', cursor: 'pointer', fontSize: '.85rem', lineHeight: 1.45 }}>
          <input
            type="checkbox" style={{ width: 'auto', marginTop: '.2rem' }}
            checked={consent} onChange={(e) => setConsent(e.target.checked)}
            aria-describedby="privacy-consent-text"
          />
          <span id="privacy-consent-text">
            <b>Data Privacy Consent.</b> I consent to Mindanao State University collecting and processing the
            personal information and documents in this application for faculty ranking and promotion, in
            accordance with the Data Privacy Act of 2012 (RA 10173). I certify that the information and
            documents I submitted are true and correct.
          </span>
        </label>

        <div className="flex mt" style={{ justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="btn btn-gold" disabled={!consent} onClick={() => consent && onConfirm({ privacyConsent: true })}
            title={consent ? undefined : 'Tick the Data Privacy consent box to submit'}>
            Yes, submit
          </button>
        </div>
      </div>
    </div>
  )
}
