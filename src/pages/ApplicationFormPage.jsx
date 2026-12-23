import { useState, useMemo, useEffect, useRef } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { useToast } from '../lib/toast.jsx'
import { getApplicationById, getDepartmentById, addApplication, saveApplication, logAudit } from '../lib/db.js'
import { CRITERIA } from '../data/isrpConfig.js'
import { submitTargetStage, stageInfo } from '../lib/workflow.js'
import { computeEvaluation } from '../lib/scoring.js'
import { validateForSubmit, DOCUMENT_CATEGORIES } from '../lib/applicationFormValidation.js'
import { useDocumentUpload } from '../hooks/useDocumentUpload.js'
import { HAS_SUPABASE } from '../services/supabaseClient.js'
import useApplicationForm from '../hooks/useApplicationForm.js'
import BasicInfoSection from '../components/application-form/BasicInfoSection.jsx'
import CriteriaSection from '../components/application-form/CriteriaSection.jsx'
import DocumentsSection from '../components/application-form/DocumentsSection.jsx'
import ScorePreviewPanel from '../components/application-form/ScorePreviewPanel.jsx'
import SubmitConfirmModal from '../components/application-form/SubmitConfirmModal.jsx'
import { AlertIcon } from '../components/Icons.jsx'

export default function ApplicationFormPage() {
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const { id } = useParams()
  const existing = id ? getApplicationById(id) : null
  const dept = getDepartmentById(user.deptId)
  const hf = useApplicationForm({ existing, user })
  const { form, set, setDocuments, addItem, updItem, delItem, setPreviousByCriterion, ev, isDraft, autoSavedAt, persist, totalItems, linkableItems, itemLabel, validation, attemptedSubmit, tryOpenConfirm, confirming, setConfirming } = hf
  const [open, setOpen] = useState('edu')
  const [drag, setDrag] = useState(false)
  const [documentType, setDocumentType] = useState(DOCUMENT_CATEGORIES[0])
  const [linkedItemId, setLinkedItemId] = useState('')
  const { uploading, uploadError, addFiles, delDoc } = useDocumentUpload({ existing, user, documents: form.documents, setDocuments })

  const onFiles = (e) => { addFiles(e.target.files, { documentType, linkedItemId, itemLabel }); e.target.value = '' }
  const onDrop = (e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files, { documentType, linkedItemId, itemLabel }) }

  // Access control — placed after all hooks (React rules of hooks) so it's
  // safe to return early. Applies to editing an existing application only;
  // a fresh /applications/new form has no `existing` to check.
  if (id && !existing) {
    return <div className="card card-pad"><h3>Application not found</h3><Link to="/applications">← Back to My Applications</Link></div>
  }
  if (existing && existing.facultyId !== user.id) {
    return <div className="card card-pad"><h3>Not authorized to edit this application.</h3><p className="muted">Only the applicant can edit their own promotion application.</p><Link to="/applications">← Back</Link></div>
  }
  if (existing && existing.stage !== 'draft' && existing.stage !== 'returned') {
    return (
      <div className="card card-pad">
        <h3>This application can no longer be edited.</h3>
        <p className="muted">It is currently at the "{stageInfo(existing.stage).label}" stage. Applications can only be edited while in Draft, or after being returned for revision.</p>
        <Link to={`/applications/${existing.id}`} className="btn btn-outline">← View application</Link>
      </div>
    )
  }
  if (!['faculty', 'chair', 'dean'].includes(user.role)) {
    return <div className="card card-pad"><h3>Only faculty may submit promotion applications.</h3><p className="muted">Chairpersons and Deans may apply for their own promotion; other reviewer roles do not hold a faculty position in this workflow.</p></div>
  }

  

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{existing ? 'Edit Application' : 'New Promotion Application'}</h1>
          <div className="sub">{user.name} · {dept?.name} · {dept?.college}</div>
        </div>
        <Link to="/applications" className="btn btn-ghost">← Cancel</Link>
      </div>

      <div className="grid-2-wide">
        <div>
          <BasicInfoSection form={form} set={set} setPreviousByCriterion={setPreviousByCriterion} CRITERIA={CRITERIA} />

          <CriteriaSection
            CRITERIA={CRITERIA} form={form} open={open} setOpen={setOpen} totalItems={totalItems}
            attemptedSubmit={attemptedSubmit} itemIssues={validation.itemIssues}
            addItem={addItem} updItem={updItem} delItem={delItem}
          />

          {attemptedSubmit && validation.errors.length > 0 && (
            <div className="card card-pad mb" style={{ borderLeft: '4px solid var(--red)' }}>
              <h3 style={{ color: 'var(--red)', marginTop: 0, display: 'flex', alignItems: 'center', gap: '.4rem' }}><AlertIcon size={18} /> Fix before submitting</h3>
              <ul style={{ margin: '.4rem 0 0', paddingLeft: '1.2rem', fontSize: '.88rem' }}>
                {validation.errors.map((e, i) => <li key={i} style={{ marginBottom: '.3rem' }}>{e}</li>)}
              </ul>
            </div>
          )}

          <DocumentsSection
            documents={form.documents} documentType={documentType} setDocumentType={setDocumentType}
            linkedItemId={linkedItemId} setLinkedItemId={setLinkedItemId} linkableItems={linkableItems}
            drag={drag} setDrag={setDrag} onFiles={onFiles} onDrop={onDrop} delDoc={delDoc}
            uploading={uploading} uploadError={uploadError}
            showReadyButton={!!(existing && HAS_SUPABASE)}
          />
        </div>

        <ScorePreviewPanel
          ev={ev} rankCategory={form.rankCategory} isDraft={isDraft} autoSavedAt={autoSavedAt}
          onSubmit={tryOpenConfirm} onSaveDraft={() => persist(false)}
        />
      </div>

      {confirming && (
        <SubmitConfirmModal
          rankCategory={form.rankCategory} academicYear={form.academicYear} totalItems={totalItems}
          documentsCount={form.documents.length} grandTotal={ev.grandTotal}
          onCancel={() => setConfirming(false)}
          onConfirm={(consent) => { setConfirming(false); persist(true, consent) }}
        />
      )}
    </>
  )
}
