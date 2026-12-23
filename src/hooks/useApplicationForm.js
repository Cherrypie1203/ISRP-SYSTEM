import { useState, useMemo, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../lib/toast.jsx'
import { getDepartmentById, addApplication, saveApplication, logAudit, notifyReviewersForStage } from '../lib/db.js'
import { CRITERIA } from '../data/isrpConfig.js'
import { computeEvaluation } from '../lib/scoring.js'
import { submitTargetStage, stageInfo } from '../lib/workflow.js'
import { validateForSubmit } from '../lib/applicationFormValidation.js'

const blank = () => ({ edu: [], work: [], prod: [], ter: [], growth: [], inst: [], ext: [] })
const blankPrev = () => ({ edu: 0, work: 0, prod: 0, ter: 0, growth: 0, inst: 0, ext: 0 })

export function useApplicationForm({ existing, user }) {
  const nav = useNavigate()
  const toast = useToast()
  const dept = getDepartmentById(user.deptId)

  const [form, setForm] = useState(() => existing ? {
    rankCategory: existing.rankCategory, currentRank: existing.currentRank,
    academicYear: existing.academicYear, previousPoints: existing.previousPoints || 0,
    previousByCriterion: existing.previousByCriterion ? { ...blankPrev(), ...existing.previousByCriterion } : (existing.previousPoints ? null : blankPrev()),
    criteria: JSON.parse(JSON.stringify(existing.criteria)), documents: [...existing.documents],
  } : {
    rankCategory: 'Associate Professor', currentRank: user.position || '',
    academicYear: 'AY 2025–2026', previousPoints: 0, previousByCriterion: blankPrev(), criteria: blank(), documents: [],
  })

  const [attemptedSubmit, setAttemptedSubmit] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [autoSavedAt, setAutoSavedAt] = useState(null)

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const setDocuments = (updater) => setForm((f) => ({ ...f, documents: typeof updater === 'function' ? updater(f.documents) : updater }))

  const setPreviousByCriterion = (key, value) => setForm((f) => ({
    ...f, previousPoints: 0, previousByCriterion: { ...(f.previousByCriterion || blankPrev()), [key]: value },
  }))

  const addItem = (key) => setForm((f) => ({
    ...f, criteria: { ...f.criteria, [key]: [...f.criteria[key], { id: 'n' + Date.now() + Math.random().toString(36).slice(2, 5), code: '', description: '', details: '', date: '', points: '', validated: true, remarks: '' }] },
  }))
  const updItem = (key, iid, patch) => setForm((f) => ({
    ...f, criteria: { ...f.criteria, [key]: f.criteria[key].map((it) => it.id === iid ? { ...it, ...patch } : it) },
  }))
  const delItem = (key, iid) => setForm((f) => ({
    ...f, criteria: { ...f.criteria, [key]: f.criteria[key].filter((it) => it.id !== iid) },
  }))

  const isDraft = existing && existing.facultyId === user.id
    && (existing.stage === 'draft' || existing.stage === 'returned' || !existing.stage)

  const firstRun = useRef(true)
  useEffect(() => {
    if (!isDraft) return
    if (firstRun.current) { firstRun.current = false; return }
    const t = setTimeout(() => {
      saveApplication({
        ...existing,
        rankCategory: form.rankCategory, currentRank: form.currentRank,
        academicYear: form.academicYear, previousPoints: Number(form.previousPoints) || 0,
        previousByCriterion: form.previousByCriterion
          ? Object.fromEntries(CRITERIA.map((c) => [c.key, Number(form.previousByCriterion[c.key]) || 0]))
          : null,
        criteria: form.criteria, documents: form.documents,
      })
      setAutoSavedAt(new Date())
    }, 2000)
    return () => clearTimeout(t)
  }, [form, isDraft, existing])

  const ev = useMemo(() => computeEvaluation({ ...form }), [form])

  const persist = (submit, { privacyConsent = false } = {}) => {
    // Submission requires Data Privacy Act (RA 10173) consent — FR-2.9.
    if (submit && !privacyConsent) {
      toast.error('Please give your Data Privacy consent before submitting.')
      return
    }
    const base = {
      facultyId: user.id, facultyName: user.name, employeeId: user.employeeId || '—',
      deptId: user.deptId, college: dept?.college || '',
      currentRank: form.currentRank, rankCategory: form.rankCategory,
      academicYear: form.academicYear, previousPoints: Number(form.previousPoints) || 0,
      previousByCriterion: form.previousByCriterion
        ? Object.fromEntries(CRITERIA.map((c) => [c.key, Number(form.previousByCriterion[c.key]) || 0]))
        : null,
      criteria: form.criteria, documents: form.documents,
    }
    let app
    if (existing) {
      app = { ...existing, ...base }
    } else {
      app = addApplication(base)
    }
    if (submit) {
      const target = submitTargetStage(user.role)
      const note = target === 'dept_review'
        ? 'Submitted to the Department Chairperson'
        : `Submitted to ${stageInfo(target).label} — own endorsement level skipped (applicant is ${user.role === 'chair' ? 'the Department Chairperson' : 'the College Dean'})`
      const now = new Date().toISOString()
      app.stage = target; app.status = 'submitted'; app.submittedAt = now
      app.privacyConsentAt = now
      app.history = [...(app.history || []),
        ...(existing ? [] : [{ id: 'h' + Date.now(), stage: 'draft', action: 'created', actor: user.name, role: user.role, note: 'Application created', at: now }]),
        { id: 'h' + Date.now() + 1, stage: target, action: 'submit', actor: user.name, role: user.role, note: `${note} · Data Privacy Act (RA 10173) consent given`, at: now },
      ]
      logAudit(user, 'SUBMIT', `Submitted application for ${form.rankCategory}`, app.id)
      notifyReviewersForStage(target, app)
    } else {
      app.stage = app.stage || 'draft'; app.status = app.status === 'submitted' ? app.status : 'draft'
      if (!app.history?.length) app.history = [{ id: 'h' + Date.now(), stage: 'draft', action: 'created', actor: user.name, role: 'faculty', note: 'Application created', at: new Date().toISOString() }]
      logAudit(user, 'SAVE_DRAFT', `Saved draft for ${form.rankCategory}`, app.id)
    }
    saveApplication(app)
    toast.success(submit ? 'Application submitted for endorsement' : 'Draft saved')
    nav(`/applications/${app.id}`)
  }

  const totalItems = CRITERIA.reduce((s, c) => s + form.criteria[c.key].length, 0)
  const linkableItems = CRITERIA.flatMap((c) =>
    form.criteria[c.key].map((it) => ({ id: it.id, label: `${c.code}. ${c.name} — ${it.description || 'Untitled item'}` }))
  )
  const itemLabel = linkableItems.find((it) => it.id === '')?.label || null
  const validation = validateForSubmit(form)

  const tryOpenConfirm = () => {
    setAttemptedSubmit(true)
    if (validation.errors.length > 0) {
      toast.error(`Fix ${validation.errors.length} issue${validation.errors.length !== 1 ? 's' : ''} before submitting — see the summary above the Documents section.`)
      return
    }
    setConfirming(true)
  }

  return {
    form, set, setDocuments, addItem, updItem, delItem,
    setPreviousByCriterion,
    ev, isDraft, autoSavedAt, persist, totalItems, linkableItems,
    itemLabel, validation, attemptedSubmit, tryOpenConfirm,
    confirming, setConfirming,
  }
}

export default useApplicationForm
