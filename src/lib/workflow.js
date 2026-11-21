// =============================================================
//  ISRP APPROVAL WORKFLOW ENGINE
//  Mirrors the official MSU promotion routing:
//  Faculty -> Dept Chair -> College Dean -> OVCAA -> CAPP -> APC/USAPP -> BOR
// =============================================================

export const ROLES = {
  faculty: { key: 'faculty', label: 'Faculty Member', short: 'Faculty' },
  chair:   { key: 'chair',   label: 'Department Chairperson', short: 'Dept Chair' },
  dean:    { key: 'dean',    label: 'College Dean', short: 'Dean' },
  ovcaa:   { key: 'ovcaa',   label: 'OVCAA Staff', short: 'OVCAA' },
  capp:    { key: 'capp',    label: 'CAPP Evaluator', short: 'CAPP' },
  apc:     { key: 'apc',     label: 'APC / USAPP Committee', short: 'APC/USAPP' },
  bor:     { key: 'bor',     label: 'Board of Regents (Secretary)', short: 'BOR' },
  admin:   { key: 'admin',   label: 'System Administrator', short: 'Admin' },
  // legacy key kept so old history entries still render; not assignable
  dept:    { key: 'dept',    label: 'Department / College (legacy)', short: 'Dept/College', legacy: true },
}

// Roles that hold an administrative post but can also apply for promotion.
export const DUAL_ROLES = ['chair', 'dean']

// Ordered workflow stages. `role` is who acts while the application sits here.
// `label` = full heading text, `short` = terse stepper label, `badge` = the
// canonical status-badge text. All stage wording lives here so headings,
// steppers and StageBadge can't drift apart (see StageBadge in ui.jsx).
export const STAGES = [
  { key: 'draft',            label: 'Draft',                 role: 'faculty', short: 'Draft',       badge: 'Draft' },
  { key: 'dept_review',      label: 'Department Endorsement (Chairperson)', role: 'chair', short: 'Dept Chair', badge: 'Dept Chair Review' },
  { key: 'college_review',   label: 'College Endorsement (Dean)', role: 'dean', short: 'Dean',     badge: 'College Dean Review' },
  { key: 'ovcaa_review',     label: 'OVCAA Completeness Check', role: 'ovcaa', short: 'OVCAA',      badge: 'OVCAA Review' },
  { key: 'capp_evaluation',  label: 'CAPP Evaluation & Scoring', role: 'capp', short: 'CAPP Scoring', badge: 'CAPP Evaluation' },
  { key: 'apc_review',       label: 'APC / USAPP Ranking',   role: 'apc',   short: 'APC/USAPP',   badge: 'APC / USAPP Review' },
  { key: 'bor_approval',     label: 'Board of Regents Approval', role: 'bor', short: 'BOR',        badge: 'For BOR Approval' },
  { key: 'approved',         label: 'Approved / Promoted',   role: null,    short: 'Approved',    badge: 'Approved' },
]

export const STAGE_KEYS = STAGES.map((s) => s.key)

export function stageInfo(key) {
  return STAGES.find((s) => s.key === key) || { key, label: key, short: key }
}

export function stageIndex(key) {
  if (key === 'rejected' || key === 'returned') return -1
  return STAGE_KEYS.indexOf(key)
}

// What action can the given role take on an application at its current stage?
export function availableAction(stage, role) {
  if (role === 'admin') return null
  const map = {
    draft:           { role: 'faculty', action: 'submit',   label: 'Submit Application', to: 'dept_review', verb: 'submitted to the Department Chairperson' },
    dept_review:     { role: 'chair',   action: 'endorse',  label: 'Endorse to College Dean', to: 'college_review', verb: 'endorsed by the Department Chairperson' },
    college_review:  { role: 'dean',    action: 'endorse',  label: 'Endorse to OVCAA', to: 'ovcaa_review', verb: 'endorsed by the College Dean' },
    ovcaa_review:    { role: 'ovcaa',   action: 'qualify',  label: 'Mark Qualified → CAPP', to: 'capp_evaluation', verb: 'marked Qualified by OVCAA' },
    capp_evaluation: { role: 'capp',    action: 'score',    label: 'Finalize Scores → APC/USAPP', to: 'apc_review', verb: 'scored by CAPP' },
    apc_review:      { role: 'apc',     action: 'rank',     label: 'Forward to BOR', to: 'bor_approval', verb: 'ranked and forwarded by APC/USAPP' },
    bor_approval:    { role: 'bor',     action: 'approve',  label: 'Record BOR Approval', to: 'approved', verb: 'approved by the Board of Regents' },
  }
  const a = map[stage]
  if (a && a.role === role) return a
  return null
}

// Where a submission enters the workflow. A chair's own application skips
// department endorsement (they cannot endorse themselves) and goes to the
// dean; a dean's own application goes straight to OVCAA.
export function submitTargetStage(role) {
  if (role === 'chair') return 'college_review'
  if (role === 'dean') return 'ovcaa_review'
  return 'dept_review'
}

// Administrative visibility scope. Chairs see their department's
// applications, deans see their whole college; everyone else is unscoped.
// `college` is the caller's resolved college name (needed for deans).
export function scopeFilter(user, college) {
  return (app) => {
    if (user.role === 'chair') return app.deptId === user.deptId
    if (user.role === 'dean') return !!college && app.college === college
    return true
  }
}

// Can this user open this application's detail page at all? Owner and
// admin always; any other non-faculty role only within scope (chair/dean
// to their own department/college, everyone else unscoped). This was
// previously an inline `isOwner || user.role === 'admin' || (user.role
// !== 'faculty' && inScope)` expression directly in ApplicationDetailPage
// — moved here so it's one auditable rule instead of logic embedded in a
// page component.
export function canViewApplication(user, app, college) {
  if (!user) return false
  if (app.facultyId === user.id) return true
  if (user.role === 'admin') return true
  if (user.role === 'faculty') return false
  return scopeFilter(user, college)(app)
}

export function canReviewDocuments(user, app, college) {
  if (!user) return false
  if (user.role === 'admin') return true
  if (['chair', 'dean'].includes(user.role)) return scopeFilter(user, college)(app)
  // OVCAA/CAPP: full read access at their stage. APC/USAPP and BOR review
  // later stages of the same application and can already see its scores
  // via canView — extend them the same read-only document access rather
  // than showing scores without the proof documents behind them.
  if (['ovcaa', 'capp', 'apc', 'bor'].includes(user.role)) return true
  return false
}

// Read access (canReviewDocuments) is broader than write access: only
// chair/dean/OVCAA may mark a document Verified or flag it as missing/
// invalid (chair/dean still scoped to their own department/college via
// canReviewDocuments). CAPP, APC and BOR stay strictly read-only, and —
// matching availableAction()'s "admin never gets a workflow action,
// oversight only" pattern — admin can review but deliberately cannot
// verify/flag either.
export function canVerifyDocuments(user, app, college) {
  if (!user || !['chair', 'dean', 'ovcaa'].includes(user.role)) return false
  return canReviewDocuments(user, app, college)
}

// Evaluator comments are for reviewers, not the applicant themself — a
// faculty member never gets to leave one, whether or not it's their own
// application (kept as a named rule here, not an inline `role !==
// 'faculty' && !isOwner` check duplicated across the page and the
// component that renders the comment box, which is how this drifted out
// of sync before).
export function canComment(user, app) {
  if (!user || user.role === 'faculty') return false
  return app.facultyId !== user.id
}

// Can this role return/reject at this stage?
export function canReturn(stage, role) {
  const a = availableAction(stage, role)
  return !!a && stage !== 'draft'
}

export function nextStage(stage) {
  const i = stageIndex(stage)
  if (i < 0 || i >= STAGES.length - 1) return null
  return STAGES[i + 1].key
}

// Build a stepper model for display
export function buildStepper(currentStage) {
  const ci = stageIndex(currentStage)
  return STAGES.map((s, i) => ({
    ...s,
    state: ci < 0 ? 'pending' : i < ci ? 'done' : i === ci ? 'current' : 'pending',
  }))
}
