// Pure validation logic for the promotion application form — split out of
// ApplicationFormPage.jsx so the page can focus on layout/orchestration.
// See CRITERIA in isrpConfig.js for the criteria structure these operate on.
import { CRITERIA } from '../data/isrpConfig.js'

export const DOCUMENT_CATEGORIES = [
  'TOR / Diploma',
  'Service Record',
  'Publication / Journal',
  'TER / Credits',
  'Training / Certification',
  'Committee / Extension',
  'Other',
]

export const MAX_FILE_MB = 15
export const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'image/webp']

// Map raw Supabase/service errors to something a faculty member can act on.
export function friendlyUploadError(raw) {
  const msg = String(raw || '').toLowerCase()
  if (msg.includes('row-level security') || msg.includes('permission') || msg.includes('not authorized')) {
    return "You don't have permission to upload documents to this application."
  }
  if (msg.includes('bucket') || msg.includes('not found')) {
    return 'Document storage is not set up yet — contact the system administrator.'
  }
  if (msg.includes('not configured')) {
    return raw
  }
  return `Upload failed: ${raw || 'unknown error'}`
}

// Everything that must hold before a faculty member can submit for
// endorsement. Draft saves are never blocked by this — only the actual
// "Submit for Endorsement" action is.
export function validateForSubmit(form) {
  const errors = []
  const itemIssues = {}

  if (!form.currentRank?.trim()) errors.push('Current Rank is required.')
  if (!form.academicYear?.trim()) errors.push('Academic Year is required.')
  else if (!/\d{4}/.test(form.academicYear)) errors.push('Academic Year should include a year, e.g. "AY 2025–2026".')

  let totalItems = 0
  CRITERIA.forEach((c) => {
    form.criteria[c.key].forEach((it) => {
      totalItems++
      if (!it.description?.trim()) itemIssues[it.id] = 'Description is required.'
      else if (!(Number(it.points) > 0)) itemIssues[it.id] = 'Points must be greater than 0.'
    })
  })
  if (totalItems === 0) errors.push('Add at least one accomplishment/criteria item before submitting.')
  else if (Object.keys(itemIssues).length > 0) {
    errors.push(`${Object.keys(itemIssues).length} criteria item(s) are missing a description or valid points.`)
  }

  if (form.documents.length === 0) {
    errors.push('Upload at least one supporting document before submitting.')
  }
  const flagged = form.documents.filter((d) => (d.isVerified ?? d.is_verified) === false)
  if (flagged.length > 0) {
    errors.push(`${flagged.length} document(s) were flagged as missing/invalid by a reviewer — remove or replace them before resubmitting.`)
  }

  const unsupported = []
  CRITERIA.forEach((c) => {
    form.criteria[c.key].forEach((it) => {
      if (Number(it.points) > 0 && !form.documents.some((d) => d.itemId === it.id)) {
        unsupported.push(`${c.code}. ${it.description || 'Untitled item'}`)
      }
    })
  })
  if (unsupported.length > 0) {
    errors.push(`${unsupported.length} claimed item(s) have no supporting document linked — use "Link to accomplishment" when uploading: ${unsupported.slice(0, 3).join('; ')}${unsupported.length > 3 ? '…' : ''}`)
  }

  return { errors, itemIssues }
}
