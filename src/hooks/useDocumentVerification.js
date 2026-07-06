// Document verify/flag logic for the application detail page — split out
// of ApplicationDetailPage.jsx, mirroring useDocumentUpload.js.
//
// The `documents` array on the application row (JSONB in Supabase mode, a
// plain field in local mode) is the actual source of truth the app
// reads/writes through saveApplication()/fetchAll() — see
// [[isrp-document-access-model]]. So verification always goes through the
// normal persist path in both modes. If a document was a genuine Supabase
// Storage upload (has a storagePath), also best-effort mirror the
// verification onto its promotion_documents row so that table doesn't
// drift stale; that write is fire-and-forget and never blocks the primary
// (JSONB) update.
import { useState } from 'react'
import { logAudit } from '../lib/db.js'
import { ROLES } from '../lib/workflow.js'
import { useDocuments } from './useDocuments.js'
import { useToast } from '../lib/toast.jsx'
import { HAS_SUPABASE } from '../services/supabaseClient.js'

export function useDocumentVerification({ app, user, persist, notifyFaculty, canVerifyDocuments }) {
  const [verificationNotes, setVerificationNotes] = useState({})
  const { verifyDocument } = useDocuments()
  const toast = useToast()

  const handleVerify = (doc, isVerified) => {
    // Only chair/dean (within scope) and OVCAA may verify/flag — CAPP,
    // APC, BOR and the applicant are read-only on documents.
    if (!canVerifyDocuments) return
    const notes = verificationNotes[doc.id] || ''
    const fresh = {
      ...app,
      documents: app.documents.map((d) => d.id === doc.id
        ? { ...d, isVerified, verificationNotes: notes, verifiedBy: user.name, verifiedAt: new Date().toISOString() }
        : d),
    }
    persist(fresh)
    logAudit(user, isVerified ? 'VERIFY_DOCUMENT' : 'FLAG_DOCUMENT', `${isVerified ? 'Verified' : 'Flagged'} document "${doc.name}" — ${app.facultyName}`, app.id)
    if (!isVerified) notifyFaculty('Document flagged', `${ROLES[user.role]?.short} flagged "${doc.name}"${notes ? `: ${notes}` : ''}. Please review and re-upload if needed.`)
    toast.success(`Document ${isVerified ? 'verified' : 'flagged as invalid/missing'}.`)
    if (HAS_SUPABASE && doc.storagePath) {
      verifyDocument(doc.id, isVerified, notes, user.id).catch(() => {})
    }
  }

  return { verificationNotes, setVerificationNotes, handleVerify }
}
