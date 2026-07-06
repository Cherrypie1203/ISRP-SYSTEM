// Upload/delete logic for the promotion application document list — split
// out of ApplicationFormPage.jsx. Operates on the caller's `documents`
// array via `setDocuments` (an updater-or-value setState, same contract
// as useState's setter) so it stays agnostic of where that array actually
// lives (nested inside `form` state on the page).
import { useState } from 'react'
import { useDocuments } from './useDocuments.js'
import { useToast } from '../lib/toast.jsx'
import { HAS_SUPABASE } from '../services/supabaseClient.js'
import { validateFileSize, validateFileType } from '../utils/validators.js'
import { ALLOWED_FILE_TYPES, MAX_FILE_MB, friendlyUploadError } from '../lib/applicationFormValidation.js'

// The Supabase upload path returns a raw promotion_documents row
// (snake_case: document_name, file_size, upload_date, ...) — normalize it
// to the same camelCase shape used everywhere else (local mode, and the
// JSONB `documents` column that's actually the app's source of truth; see
// [[isrp-document-access-model]]) so downstream rendering doesn't need to
// special-case where a document came from.
function normalizeUploadedDoc(row, fallback) {
  return {
    id: row.id,
    name: row.document_name || fallback.name,
    type: fallback.type,
    size: row.file_size ?? fallback.size,
    uploadedAt: row.upload_date || row.created_at || fallback.uploadedAt,
    dataUrl: null,
    fileUrl: row.fileUrl || row.file_url,
    storagePath: row.storagePath,
    documentType: row.document_type || fallback.documentType,
    itemId: row.item_id ?? fallback.itemId,
    itemLabel: row.item_label ?? fallback.itemLabel,
  }
}

export function useDocumentUpload({ existing, user, documents, setDocuments }) {
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState(null)
  const { uploadDocument, deleteDocument } = useDocuments()
  const toast = useToast()

  const addFiles = async (files, { documentType, linkedItemId, itemLabel }) => {
    setUploadError(null)
    const selected = Array.from(files || [])
    for (const file of selected) {
      if (!validateFileType(file, ALLOWED_FILE_TYPES)) {
        setUploadError(`"${file.name}" is not a supported file type. Upload a PDF or image (JPG, PNG, WEBP).`)
        continue
      }
      if (!validateFileSize(file, MAX_FILE_MB)) {
        setUploadError(`"${file.name}" is larger than ${MAX_FILE_MB} MB. Please compress it or split it into smaller files.`)
        continue
      }
      if (existing && HAS_SUPABASE) {
        setUploading(true)
        const result = await uploadDocument(file, existing.id, documentType, user.id, linkedItemId || null, itemLabel)
        setUploading(false)
        if (!result.success) {
          // A real Supabase upload failure must stay a failure — silently
          // attaching a local dataURL "fallback" here would show the
          // faculty member a document that looks successfully uploaded
          // (with a preview and everything) when nothing was actually
          // saved server-side. Surface the error and let them retry.
          setUploadError(friendlyUploadError(result.error))
        } else {
          const doc = normalizeUploadedDoc(result.data, { name: file.name, type: file.type, size: file.size, uploadedAt: new Date().toISOString(), documentType, itemId: linkedItemId || null, itemLabel })
          setDocuments((prev) => [doc, ...prev])
        }
      } else {
        // True local/offline mode (no Supabase configured at all) — a
        // dataURL *is* the real, permanent storage here, not a fallback.
        const meta = { id: 'd' + Date.now() + Math.random().toString(36).slice(2, 5), name: file.name, type: file.type, size: file.size, uploadedAt: new Date().toISOString(), dataUrl: null, documentType, itemId: linkedItemId || null, itemLabel }
        if (file.size <= 1500000) {
          meta.dataUrl = await new Promise((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result)
            reader.readAsDataURL(file)
          })
        }
        setDocuments((prev) => [...prev, meta])
      }
    }
  }

  const delDoc = (did) => {
    const doc = documents.find((d) => d.id === did)
    setDocuments((prev) => prev.filter((d) => d.id !== did))
    // Only real Supabase-uploaded files have a storagePath; local dataURL
    // docs have nothing in Storage/the documents table to clean up.
    if (existing && HAS_SUPABASE && doc?.storagePath) {
      deleteDocument(did, doc.storagePath).then((res) => {
        if (!res.success) toast.error(res.error || 'File removed here, but failed to delete from storage.')
      })
    }
  }

  return { uploading, uploadError, setUploadError, addFiles, delDoc }
}
