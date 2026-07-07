// Integration test for the full promotion-application lifecycle, driven
// through the same db.js + workflow.js functions the real pages use
// (ApplicationFormPage's persist(), ApplicationDetailPage's advance()).
// Runs against db.js's local (localStorage) backend — there is no browser
// automation available in this environment (see run-skill note), so this
// is the closest practical stand-in for an end-to-end test: it exercises
// real persistence and real stage-transition logic, just without a UI.
import { describe, it, expect, beforeEach } from 'vitest'
import { addApplication, updateApplication, getApplicationById, getApplicationsByFaculty, notifyReviewersForStage, getNotifications, resetDatabase, REMOTE } from './db.js'
import { submitTargetStage, availableAction, stageInfo, scopeFilter } from './workflow.js'

const faculty = { id: 'u_fac', role: 'faculty', deptId: 'dep_is' }
const chair = { id: 'u_chair', role: 'chair', deptId: 'dep_is' }
const dean = { id: 'u_dean', role: 'dean', deptId: 'dep_is' }
const ovcaa = { id: 'u_ovcaa', role: 'ovcaa' }
const capp = { id: 'u_capp', role: 'capp' }
const apc = { id: 'u_apc', role: 'apc' }
const bor = { id: 'u_bor', role: 'bor' }
const COLLEGE = 'College of Information and Computing Sciences'

// Mirrors ApplicationDetailPage's advance(): the acting user's role must
// have an action available at the application's current stage.
function advance(app, actor) {
  const action = availableAction(app.stage, actor.role)
  expect(action, `${actor.role} should have an action at stage ${app.stage}`).not.toBeNull()
  const fresh = { ...app, stage: action.to, status: action.to === 'approved' ? 'approved' : 'under_review' }
  return updateApplication(app.id, fresh)
}

beforeEach(() => {
  resetDatabase()
})

describe('local-mode default', () => {
  it('runs in local (non-Supabase) mode when no Supabase env vars are configured', () => {
    // Matches the project's actual demo setup: no .env in this test
    // environment, so remoteDb.js's isRemote() must be false and db.js
    // must fall back to the synchronous localStorage backend.
    expect(REMOTE).toBe(false)
  })
})

describe('full application lifecycle', () => {
  it('walks a draft all the way to approved through every stage in order', () => {
    let app = addApplication({
      facultyId: faculty.id, facultyName: 'Test Faculty', deptId: faculty.deptId, college: COLLEGE,
      rankCategory: 'Associate Professor', currentRank: 'Assistant Professor IV',
    })
    expect(app.stage).toBe('draft')

    // Submit — a plain faculty member's application starts at the chair.
    app = updateApplication(app.id, { stage: submitTargetStage(faculty.role), status: 'submitted' })
    expect(app.stage).toBe('dept_review')

    app = advance(app, chair)
    expect(app.stage).toBe('college_review')

    app = advance(app, dean)
    expect(app.stage).toBe('ovcaa_review')

    app = advance(app, ovcaa)
    expect(app.stage).toBe('capp_evaluation')

    app = advance(app, capp)
    expect(app.stage).toBe('apc_review')

    app = advance(app, apc)
    expect(app.stage).toBe('bor_approval')

    app = advance(app, bor)
    expect(app.stage).toBe('approved')
    expect(app.status).toBe('approved')
  })

  it('rejects an out-of-turn advance (wrong role for the current stage)', () => {
    let app = addApplication({ facultyId: faculty.id, deptId: faculty.deptId, college: COLLEGE, rankCategory: 'Associate Professor' })
    app = updateApplication(app.id, { stage: 'dept_review', status: 'submitted' })
    // CAPP has no business acting while the application sits at dept_review.
    expect(availableAction(app.stage, 'capp')).toBeNull()
    expect(() => advance(app, capp)).toThrow()
  })

  it("a chair's own submission skips their own endorsement level", () => {
    let app = addApplication({ facultyId: chair.id, deptId: chair.deptId, college: COLLEGE, rankCategory: 'Associate Professor' })
    const target = submitTargetStage(chair.role)
    expect(target).toBe('college_review')
    app = updateApplication(app.id, { stage: target, status: 'submitted' })
    // The dean acts next, not another chair — chair cannot endorse this one.
    expect(availableAction(app.stage, 'chair')).toBeNull()
    expect(availableAction(app.stage, 'dean')?.action).toBe('endorse')
  })

  it("a dean's own submission skips both department and college endorsement", () => {
    const target = submitTargetStage(dean.role)
    expect(target).toBe('ovcaa_review')
  })
})

describe('department/college scoping stays consistent through persistence', () => {
  it("a chair only sees a persisted application from their own department in scope", () => {
    const inDept = addApplication({ facultyId: 'u_a', deptId: 'dep_is', college: COLLEGE, rankCategory: 'Associate Professor' })
    const outOfDept = addApplication({ facultyId: 'u_b', deptId: 'dep_math', college: 'College of Natural Sciences and Mathematics', rankCategory: 'Associate Professor' })

    const filter = scopeFilter(chair, COLLEGE)
    expect(filter(getApplicationById(inDept.id))).toBe(true)
    expect(filter(getApplicationById(outOfDept.id))).toBe(false)
  })

  it('getApplicationsByFaculty never returns another faculty member\'s applications', () => {
    addApplication({ facultyId: 'u_a', deptId: 'dep_is', college: COLLEGE, rankCategory: 'Associate Professor' })
    addApplication({ facultyId: 'u_b', deptId: 'dep_is', college: COLLEGE, rankCategory: 'Full Professor' })

    const mine = getApplicationsByFaculty('u_a')
    expect(mine).toHaveLength(1)
    expect(mine.every((a) => a.facultyId === 'u_a')).toBe(true)
  })
})

describe('reviewer notifications at each stage transition', () => {
  // Real seeded accounts (src/data/seed.js) — usr_chair/usr_dept are the
  // real IS-department chair/CICS dean, so notifyReviewersForStage's
  // dept_id/college scoping is exercised against real persisted users,
  // not the plain test-fixture objects used elsewhere in this file for
  // availableAction()/advance() checks.
  const ICS = 'Information and Computing Sciences'

  it('notifies the department chair when an application reaches dept_review', () => {
    const app = addApplication({ facultyId: 'u_new', facultyName: 'New Person', deptId: 'dep_is', college: ICS, rankCategory: 'Associate Professor' })
    notifyReviewersForStage('dept_review', app)
    const notifs = getNotifications('usr_chair')
    expect(notifs.some((n) => n.applicationId === app.id && n.message.includes('New Person'))).toBe(true)
  })

  it('notifies the college dean when an application reaches college_review', () => {
    const app = addApplication({ facultyId: 'u_new2', facultyName: 'Another Person', deptId: 'dep_is', college: ICS, rankCategory: 'Associate Professor' })
    notifyReviewersForStage('college_review', app)
    const notifs = getNotifications('usr_dept')
    expect(notifs.some((n) => n.applicationId === app.id)).toBe(true)
  })

  it('does not notify a chair from a different department', () => {
    const app = addApplication({ facultyId: 'u_new3', facultyName: 'Math Person', deptId: 'dep_math', college: 'Natural Sciences and Mathematics', rankCategory: 'Associate Professor' })
    notifyReviewersForStage('dept_review', app)
    const notifs = getNotifications('usr_chair') // the IS chair, not math
    expect(notifs.some((n) => n.applicationId === app.id)).toBe(false)
  })

  it('notifies every holder of a system-wide reviewing role (ovcaa/capp/apc/bor)', () => {
    const app = addApplication({ facultyId: 'u_new4', facultyName: 'Someone', deptId: 'dep_is', college: ICS, rankCategory: 'Associate Professor' })
    notifyReviewersForStage('ovcaa_review', app)
    notifyReviewersForStage('capp_evaluation', app)
    notifyReviewersForStage('apc_review', app)
    notifyReviewersForStage('bor_approval', app)
    expect(getNotifications('usr_ovcaa').some((n) => n.applicationId === app.id)).toBe(true)
    expect(getNotifications('usr_capp').some((n) => n.applicationId === app.id)).toBe(true)
    expect(getNotifications('usr_apc').some((n) => n.applicationId === app.id)).toBe(true)
    expect(getNotifications('usr_bor').some((n) => n.applicationId === app.id)).toBe(true)
  })

  it('is a no-op for stages with no reviewing role (draft, approved)', () => {
    const app = addApplication({ facultyId: 'u_new5', deptId: 'dep_is', college: ICS, rankCategory: 'Associate Professor' })
    expect(() => notifyReviewersForStage('draft', app)).not.toThrow()
    expect(() => notifyReviewersForStage('approved', app)).not.toThrow()
  })
})

describe('resetDatabase', () => {
  it('re-seeds a fresh set of applications each time (test isolation works)', () => {
    addApplication({ facultyId: 'u_x', deptId: 'dep_is', college: COLLEGE, rankCategory: 'Associate Professor' })
    const before = getApplicationsByFaculty('u_x')
    expect(before).toHaveLength(1)

    resetDatabase()

    expect(getApplicationsByFaculty('u_x')).toHaveLength(0)
  })
})
