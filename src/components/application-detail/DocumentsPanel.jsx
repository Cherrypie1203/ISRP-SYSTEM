import { Badge } from '../ui.jsx'
import { fileSize } from '../../lib/format.js'
import { ROLES } from '../../lib/workflow.js'
import { FileTextIcon, CheckIcon, FlagIcon, EyeIcon, DownloadIcon } from '../Icons.jsx'

export default function DocumentsPanel({
  documents, isOwner, canReview, canVerifyDocuments, user,
  verificationNotes, setVerificationNotes, handleVerify,
}) {
  return (
    <div className="card mb">
      <div id="documents" className="card-head"><h3>Supporting Documents</h3><Badge tone="gray">{documents.length} file{documents.length !== 1 ? 's' : ''}</Badge></div>
      <div className="card-pad">
        {!(isOwner || canReview) && (
          <div className="note note-warning">
            Documents are shown for authorized reviewers only.
          </div>
        )}
        {(isOwner || canReview) && documents.length === 0 && <span className="muted">No documents uploaded.</span>}
        {(isOwner || canReview) && documents.length > 0 && (
          <div className="doc-list">
            {documents.map((d) => {
              const fileUrl = d.fileUrl || d.publicUrl || d.file_url || d.public_url || d.dataUrl
              const verifiedRaw = d.is_verified ?? d.isVerified
              const verified = verifiedRaw === true
              const flaggedInvalid = verifiedRaw === false
              const note = d.verification_notes || d.verificationNotes
              return (
                <div key={d.id} className={`doc-card ${flaggedInvalid ? 'flagged' : verified ? 'verified' : ''}`}>
                  <div className="doc-head">
                    <div className="doc-meta">
                      <span className="doc-name"><FileTextIcon size={15} /> {d.name}</span>
                      <small className="muted">{fileSize(d.size)}</small>
                      {(d.document_type || d.documentType) && <small className="muted">· {d.document_type || d.documentType}</small>}
                      {d.itemLabel && <small className="muted">· linked to {d.itemLabel}</small>}
                      {verified && <Badge tone="green"><CheckIcon size={12} /> Verified</Badge>}
                      {flaggedInvalid && <Badge tone="red"><FlagIcon size={12} /> Flagged missing/invalid</Badge>}
                      {verifiedRaw == null && canVerifyDocuments && <Badge tone="amber">Pending verification</Badge>}
                    </div>
                    <div className="doc-actions">
                      {fileUrl ? (
                        <>
                          <a className="btn btn-outline btn-sm" href={fileUrl} target="_blank" rel="noreferrer" title={`View ${d.name}`}><EyeIcon size={14} /> View</a>
                          <a className="btn btn-outline btn-sm" href={fileUrl} download={d.name} title={`Download ${d.name}`}><DownloadIcon size={14} /> Download</a>
                        </>
                      ) : (
                        <small className="muted">metadata only</small>
                      )}
                    </div>
                  </div>
                  {note && <div className="doc-note">Notes: {note}</div>}
                  {canVerifyDocuments && (
                    <div className="doc-verify">
                      <textarea
                        placeholder={user.role === 'ovcaa' ? 'Reason if flagging as missing/invalid (optional)' : 'Verification notes (optional)'}
                        value={verificationNotes[d.id] || ''}
                        onChange={(e) => setVerificationNotes((prev) => ({ ...prev, [d.id]: e.target.value }))}
                        style={{ minHeight: 70 }}
                      />
                      <div className="flex wrap" style={{ gap: '.5rem', marginTop: '.5rem' }}>
                        <button className="btn btn-primary btn-sm" onClick={() => handleVerify(d, true)}><CheckIcon size={14} /> Mark verified</button>
                        <button className="btn btn-outline btn-sm" style={{ color: 'var(--red)', borderColor: 'var(--red)' }} onClick={() => handleVerify(d, false)}><FlagIcon size={13} /> {user.role === 'ovcaa' ? 'Flag as missing/invalid' : 'Mark not verified'}</button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
        {!canVerifyDocuments && canReview && (
          <div className="note note-info mt" style={{ marginTop: '1rem' }}>
            Read-only document access for {ROLES[user.role]?.short}. Use the uploaded files to confirm scoring and completeness.
          </div>
        )}
      </div>
    </div>
  )
}
