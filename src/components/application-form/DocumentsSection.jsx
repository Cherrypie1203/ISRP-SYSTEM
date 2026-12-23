import { fileSize } from '../../lib/format.js'
import { DOCUMENT_CATEGORIES } from '../../lib/applicationFormValidation.js'
import { PaperclipIcon, FileTextIcon, FlagIcon, XIcon } from '../Icons.jsx'

export default function DocumentsSection({
  documents, documentType, setDocumentType, linkedItemId, setLinkedItemId, linkableItems,
  drag, setDrag, onFiles, onDrop, delDoc, uploading, uploadError,
  showReadyButton,
}) {
  return (
    <div className="card card-pad">
      <h3>Supporting Documents</h3>
      <div className="divider" />
      <label
        className={`dropzone ${drag ? 'drag' : ''}`} style={{ display: 'block' }}
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
      >
        <PaperclipIcon size={17} /> <b>Drag &amp; drop files here</b> or click to browse
        <input type="file" multiple style={{ display: 'none' }} onChange={onFiles} />
      </label>
      <div className="hint" style={{ marginTop: '.5rem' }}>PDF, images or scans of your TOR, certificates, SOs, journals, etc. Files up to 1.5 MB are previewable in-app.</div>
      <div className="field-row" style={{ alignItems: 'flex-end', marginTop: '.6rem' }}>
        <div className="field" style={{ flex: '1 1 200px' }}>
          <label>Document Category</label>
          <select value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
            {DOCUMENT_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </div>
        <div className="field" style={{ flex: '1 1 260px' }}>
          <label>Link to accomplishment (optional)</label>
          <select value={linkedItemId} onChange={(e) => setLinkedItemId(e.target.value)}>
            <option value="">General — not tied to a specific item</option>
            {linkableItems.map((it) => <option key={it.id} value={it.id}>{it.label}</option>)}
          </select>
        </div>
        {showReadyButton && (
          <div className="field" style={{ flex: '0 0 140px' }}>
            <label>&nbsp;</label>
            <button type="button" className="btn btn-outline btn-block" disabled>{uploading ? 'Uploading…' : 'Ready to upload'}</button>
          </div>
        )}
      </div>
      <div className="hint" style={{ marginTop: '.3rem' }}>New uploads are tagged with the category and item selected above — pick them before browsing/dropping files. Files already uploaded keep their original tag.</div>
      {uploadError && <div className="note note-danger">{uploadError}</div>}
      <div style={{ marginTop: '.8rem' }}>
        {documents.length === 0 && <span className="muted" style={{ fontSize: '.85rem' }}>No documents uploaded yet.</span>}
        {documents.map((d) => (
          <span className="pill-file" key={d.id}>
            <FileTextIcon size={14} /> {d.name} <small className="muted">{fileSize(d.size)}</small>
            {d.documentType && <small className="muted"> · {d.documentType}</small>}
            {d.itemLabel && <small className="muted"> · linked to {d.itemLabel}</small>}
            {d.flagged && <span className="badge b-red" title={d.flagNote}><FlagIcon size={11} /> Flagged</span>}
            <button className="btn btn-ghost btn-sm" style={{ padding: 0, color: 'var(--red)' }} onClick={() => delDoc(d.id)} aria-label={`Remove ${d.name}`}><XIcon size={14} /></button>
          </span>
        ))}
      </div>
    </div>
  )
}
