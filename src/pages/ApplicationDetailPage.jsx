import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { useToast } from '../lib/toast.jsx'
import { getApplicationById, saveApplication, logAudit, addNotification, notifyReviewersForStage, getUserCollege } from '../lib/db.js'
import { CRITERIA } from '../data/isrpConfig.js'
import { computeEvaluation } from '../lib/scoring.js'
import { availableAction, scopeFilter, canReviewDocuments, canVerifyDocuments as canVerifyDocumentsFn, canComment, canViewApplication, stageInfo } from '../lib/workflow.js'
import { Stepper, StageBadge } from '../components/ui.jsx'
import { useDocumentVerification } from '../hooks/useDocumentVerification.js'
import ActionBanner from '../components/application-detail/ActionBanner.jsx'
import CriteriaScoring from '../components/application-detail/CriteriaScoring.jsx'
import DocumentsPanel from '../components/application-detail/DocumentsPanel.jsx'
import CommentsPanel from '../components/application-detail/CommentsPanel.jsx'
import EvaluationSummaryPanel from '../components/application-detail/EvaluationSummaryPanel.jsx'
import WorkflowHistoryPanel from '../components/application-detail/WorkflowHistoryPanel.jsx'
import { PrinterIcon } from '../components/Icons.jsx'

export default function ApplicationDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const [app, setApp] = useState(() => getApplicationById(id))
  const [documents, setDocuments] = useState(() => (getApplicationById(id)?.documents || []))
  const [scoring, setScoring] = useState(false)
  const [draftCriteria, setDraftCriteria] = useState(() => app ? JSON.parse(JSON.stringify(app.criteria)) : null)
  const [comment, setComment] = useState('')
  const [resNo, setResNo] = useState('')
  const [returnNote, setReturnNote] = useState('')
  const [showReturn, setShowReturn] = useState(false)

  // canVerifyDocuments must be computed before the early returns below
  // (it's passed into useDocumentVerification, a hook, which must be
  // called unconditionally on every render — React's rules of hooks) but
  // it depends on `app`, which may still be null/undefined at this point.
  // Guard it here rather than moving the hook call after the guards.
  const college = getUserCollege(user)
  const canVerifyDocuments = app ? canVerifyDocumentsFn(user, app, college) : false
  const persist = (next) => { saveApplication(next); setApp({ ...next }); if (next.documents) setDocuments(next.documents) }
  const notifyFaculty = (title, msg) => addNotification(app?.facultyId, title, msg, app?.id)
  const { verificationNotes, setVerificationNotes, handleVerify } = useDocumentVerification({ app, user, persist, notifyFaculty, canVerifyDocuments })

  if (!app) return <div className="card card-pad"><h3>Application not found</h3><Link to="/">← Back</Link></div>

  const ev = computeEvaluation(scoring ? { ...app, criteria: draftCriteria } : app)
  const isOwner = app.facultyId === user.id
  // Chairs/deans may only act within their department/college scope,
  // and nobody endorses their own application.
  const inScope = scopeFilter(user, college)(app)
  const canReview = canReviewDocuments(user, app, college)
  const action = (!isOwner && inScope) ? availableAction(app.stage, user.role) : null
  if (!canViewApplication(user, app, college)) return <div className="card card-pad"><h3>Not authorized to view this application.</h3></div>

  const advance = () => {
    // Defense in depth: the action button only renders when `action` is
    // non-null (role/stage match via availableAction), but re-check here
    // too so this can't fire from a stale reference or a re-render race.
    if (!action) return
    const to = action.to
    const fresh = { ...app }
    // CAPP finalize: persist validated scores + evaluation snapshot
    if (action.action === 'score') {
      fresh.criteria = draftCriteria
      fresh.evaluationSnapshot = computeEvaluation({ ...fresh })
      setScoring(false)
    }
    fresh.stage = to
    fresh.status = to === 'approved' ? 'approved' : 'under_review'
    fresh.history = [...(fresh.history || []), {
      id: 'h' + Date.now(), stage: to, action: action.action, actor: user.name, role: user.role,
      note: action.verb.charAt(0).toUpperCase() + action.verb.slice(1), at: new Date().toISOString(),
    }]
    if (action.action === 'approve') {
      fresh.borResolution = { number: resNo || 'BOR Resolution (pending number)', file: 'BOR-Resolution.pdf', date: new Date().toISOString() }
    }
    persist(fresh)
    logAudit(user, action.action.toUpperCase(), `${action.verb} — ${app.facultyName}`, app.id)
    notifyFaculty('Application update', `Your application was ${action.verb}.`)
    notifyReviewersForStage(to, fresh)
    toast.success(`Application ${action.verb}.`)
    if (action.action === 'approve') toast.success('Promotion recorded.')
  }

  const doReturn = () => {
    // Same defense-in-depth as advance(): only the role/stage that already
    // has an available action may return the application.
    if (!action || app.stage === 'draft') return
    const fresh = { ...app, stage: 'returned', status: 'returned' }
    fresh.history = [...(fresh.history || []), {
      id: 'h' + Date.now(), stage: 'returned', action: 'return', actor: user.name, role: user.role,
      note: 'Returned to applicant' + (returnNote ? `: ${returnNote}` : ''), at: new Date().toISOString(),
    }]
    persist(fresh)
    logAudit(user, 'RETURN', `Returned application — ${app.facultyName}`, app.id)
    notifyFaculty('Application returned', returnNote || 'Your application was returned for revision.')
    toast.info('Application returned to applicant.')
    setShowReturn(false)
  }

  const addComment = () => {
    if (!canComment(user, app) || !comment.trim()) return
    const fresh = { ...app, evaluatorComments: [...(app.evaluatorComments || []), { id: 'c' + Date.now(), by: user.name, role: user.role, text: comment.trim(), at: new Date().toISOString() }] }
    persist(fresh); setComment('')
    toast.success('Comment added')
  }

  // scoring edits
  const updScore = (key, iid, patch) =>
    setDraftCriteria((c) => ({ ...c, [key]: c[key].map((it) => it.id === iid ? { ...it, ...patch } : it) }))

  // Documents tagged to a specific criterion line item (see "Link to
  // accomplishment" in ApplicationFormPage) — surfaced beside that item so
  // evaluators don't have to cross-reference the flat document list.
  const docsForItem = (itemId) => documents.filter((d) => d.itemId === itemId)

  return (
    <>
      {/* Printed report header — shown ONLY on the printout (the on-screen
          page-head below is no-print). Gives the sheet a proper report
          title and the applicant's profile, so a printed summary is
          self-identifying instead of starting straight at the criteria. */}
      <div className="print-only print-report">
        <div className="print-report-title">Mindanao State University – Marawi City</div>
        <div className="print-report-sub">Integrated Scheme for Ranking and Promotion (ISRP) · Faculty Evaluation Summary</div>
        <div className="print-report-profile">
          <div><span>Faculty</span><b>{app.facultyName}</b></div>
          <div><span>Employee ID</span><b>{app.employeeId || '—'}</b></div>
          <div><span>College</span><b>{app.college}</b></div>
          <div><span>Current Rank</span><b>{app.currentRank}</b></div>
          <div><span>Applying For</span><b>{app.rankCategory}</b></div>
          <div><span>Academic Year</span><b>{app.academicYear}</b></div>
          <div><span>Workflow Stage</span><b>{stageInfo(app.stage).label}</b></div>
          {app.borResolution && <div><span>BOR Resolution</span><b>{app.borResolution.number}</b></div>}
        </div>
      </div>

      <div className="page-head no-print">
        <div>
          <Link to={isOwner || user.role === 'faculty' || user.role === 'admin' ? '/applications' : '/queue'} className="muted" style={{ fontSize: '.85rem' }}>← Back</Link>
          <h1 style={{ marginTop: '.2rem' }}>{app.facultyName}</h1>
          <div className="sub">{app.employeeId} · {app.currentRank} → <b>{app.rankCategory}</b> · {app.college}</div>
        </div>
        <div className="flex">
          <StageBadge stage={app.stage} />
          <button className="btn btn-outline btn-sm" onClick={() => window.print()}><PrinterIcon /> Print Summary</button>
        </div>
      </div>

      <div className="card card-pad mb no-print">
        <Stepper stage={app.stage} />
      </div>

      <ActionBanner
        action={action} app={app} user={user} scoring={scoring}
        onStartScoring={() => { setScoring(true); setDraftCriteria(JSON.parse(JSON.stringify(app.criteria))) }}
        resNo={resNo} setResNo={setResNo} advance={advance}
        showReturn={showReturn} setShowReturn={setShowReturn}
        returnNote={returnNote} setReturnNote={setReturnNote} doReturn={doReturn}
      />

      <div className="grid-2-wide">
        {/* Screen-only: the detailed item list, documents and comments.
            The printed summary uses the Evaluation Summary panel instead,
            so the criteria aren't listed twice on paper. */}
        <div className="no-print">
          <CriteriaScoring
            CRITERIA={CRITERIA} app={app} draftCriteria={draftCriteria} scoring={scoring}
            updScore={updScore} docsForItem={docsForItem} isOwner={isOwner} canReview={canReview}
            advance={advance} onCancelScoring={() => setScoring(false)}
          />

          <DocumentsPanel
            documents={documents} isOwner={isOwner} canReview={canReview} canVerifyDocuments={canVerifyDocuments}
            user={user} verificationNotes={verificationNotes} setVerificationNotes={setVerificationNotes}
            handleVerify={handleVerify}
          />

          <CommentsPanel app={app} canComment={canComment(user, app)} comment={comment} setComment={setComment} addComment={addComment} />
        </div>

        {/* Right rail: evaluation summary + history */}
        <div>
          <EvaluationSummaryPanel app={app} ev={ev} />

          {isOwner && (app.stage === 'draft' || app.stage === 'returned') && (
            <Link to={`/applications/${app.id}/edit`} className="btn btn-gold btn-block mb no-print">Edit & resubmit</Link>
          )}

          <div className="no-print">
            <WorkflowHistoryPanel app={app} />
          </div>
        </div>
      </div>
    </>
  )
}
