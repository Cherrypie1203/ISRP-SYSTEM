import { describe, it, expect } from 'vitest'
import {
  ROLES, DUAL_ROLES, STAGES, STAGE_KEYS,
  stageInfo, stageIndex, availableAction, submitTargetStage,
  scopeFilter, canReviewDocuments, canVerifyDocuments, canComment, canViewApplication, canReturn, nextStage, buildStepper,
} from './workflow.js'

const app = (overrides = {}) => ({
  id: 'app_1', facultyId: 'fac_1', deptId: 'dep_is', college: 'College of ICS', stage: 'draft', ...overrides,
})

describe('stageInfo / stageIndex', () => {
  it('resolves a known stage to its full descriptor', () => {
    expect(stageInfo('capp_evaluation').role).toBe('capp')
    expect(stageInfo('capp_evaluation').label).toMatch(/CAPP/)
  })
  it('falls back to the raw key for an unknown stage', () => {
    expect(stageInfo('nonsense').label).toBe('nonsense')
  })
  it('orders stages by their position in STAGES', () => {
    expect(stageIndex('draft')).toBe(0)
    expect(stageIndex('capp_evaluation')).toBeGreaterThan(stageIndex('ovcaa_review'))
  })
  it('treats rejected/returned as having no stage index', () => {
    expect(stageIndex('returned')).toBe(-1)
    expect(stageIndex('rejected')).toBe(-1)
  })
})

describe('availableAction — who can act at each stage', () => {
  it('only the matching role gets an action at a given stage', () => {
    expect(availableAction('dept_review', 'chair')?.action).toBe('endorse')
    expect(availableAction('dept_review', 'dean')).toBeNull()
    expect(availableAction('dept_review', 'faculty')).toBeNull()
    expect(availableAction('dept_review', 'admin')).toBeNull()
  })
  it('routes each stage to the correct sole actor', () => {
    expect(availableAction('college_review', 'dean')?.action).toBe('endorse')
    expect(availableAction('ovcaa_review', 'ovcaa')?.action).toBe('qualify')
    expect(availableAction('capp_evaluation', 'capp')?.action).toBe('score')
    expect(availableAction('apc_review', 'apc')?.action).toBe('rank')
    expect(availableAction('bor_approval', 'bor')?.action).toBe('approve')
  })
  it('has no action at terminal stages', () => {
    expect(availableAction('approved', 'bor')).toBeNull()
    expect(availableAction('draft', 'faculty')?.action).toBe('submit')
  })
  it('admin never gets a workflow action (oversight only)', () => {
    for (const s of STAGE_KEYS) expect(availableAction(s, 'admin')).toBeNull()
  })
})

describe('submitTargetStage — dual-role self-submission skip', () => {
  it('a plain faculty submission goes to the department chair', () => {
    expect(submitTargetStage('faculty')).toBe('dept_review')
  })
  it("a chair's own application skips department endorsement", () => {
    expect(submitTargetStage('chair')).toBe('college_review')
  })
  it("a dean's own application skips both department and college endorsement", () => {
    expect(submitTargetStage('dean')).toBe('ovcaa_review')
  })
})

describe('scopeFilter — chair/dean department & college scoping', () => {
  it('a chair only sees applications from their own department', () => {
    const chair = { role: 'chair', deptId: 'dep_is' }
    expect(scopeFilter(chair, 'College of ICS')(app({ deptId: 'dep_is' }))).toBe(true)
    expect(scopeFilter(chair, 'College of ICS')(app({ deptId: 'dep_math' }))).toBe(false)
  })
  it("a dean sees every department within their own college", () => {
    const dean = { role: 'dean', deptId: 'dep_is' }
    expect(scopeFilter(dean, 'College of ICS')(app({ deptId: 'dep_is', college: 'College of ICS' }))).toBe(true)
    expect(scopeFilter(dean, 'College of ICS')(app({ deptId: 'dep_cs', college: 'College of ICS' }))).toBe(true)
    expect(scopeFilter(dean, 'College of ICS')(app({ deptId: 'dep_math', college: 'College of NSM' }))).toBe(false)
  })
  it('every other role is unscoped (sees everything)', () => {
    for (const role of ['ovcaa', 'capp', 'apc', 'bor', 'admin']) {
      expect(scopeFilter({ role }, '')(app({ deptId: 'dep_math', college: 'College of NSM' }))).toBe(true)
    }
  })
})

describe('canReviewDocuments — read access to supporting documents', () => {
  it('admin can always review', () => {
    expect(canReviewDocuments({ role: 'admin' }, app(), '')).toBe(true)
  })
  it('chair/dean are scoped exactly like scopeFilter', () => {
    const chair = { role: 'chair', deptId: 'dep_is' }
    expect(canReviewDocuments(chair, app({ deptId: 'dep_is' }), 'College of ICS')).toBe(true)
    expect(canReviewDocuments(chair, app({ deptId: 'dep_math' }), 'College of ICS')).toBe(false)
  })
  it('OVCAA, CAPP, APC and BOR all get read access regardless of scope', () => {
    for (const role of ['ovcaa', 'capp', 'apc', 'bor']) {
      expect(canReviewDocuments({ role }, app({ deptId: 'dep_math' }), '')).toBe(true)
    }
  })
  it('a plain faculty member (not the owner) cannot review', () => {
    expect(canReviewDocuments({ role: 'faculty' }, app(), '')).toBe(false)
  })
  it('returns false with no user', () => {
    expect(canReviewDocuments(null, app(), '')).toBe(false)
  })
})

describe('canVerifyDocuments — write access (verify/flag) is narrower than read access', () => {
  it('chair/dean/OVCAA can verify, scoped the same way as canReviewDocuments', () => {
    const chair = { role: 'chair', deptId: 'dep_is' }
    expect(canVerifyDocuments(chair, app({ deptId: 'dep_is' }), 'College of ICS')).toBe(true)
    expect(canVerifyDocuments(chair, app({ deptId: 'dep_math' }), 'College of ICS')).toBe(false)
    expect(canVerifyDocuments({ role: 'ovcaa' }, app(), '')).toBe(true)
  })
  it('CAPP, APC and BOR can read but never verify/flag', () => {
    for (const role of ['capp', 'apc', 'bor']) {
      expect(canReviewDocuments({ role }, app(), '')).toBe(true)
      expect(canVerifyDocuments({ role }, app(), '')).toBe(false)
    }
  })
  it('admin can read but deliberately cannot verify/flag (oversight only, matches availableAction)', () => {
    expect(canReviewDocuments({ role: 'admin' }, app(), '')).toBe(true)
    expect(canVerifyDocuments({ role: 'admin' }, app(), '')).toBe(false)
  })
})

describe('canComment — evaluator comments are reviewer-only', () => {
  it('a faculty member can never comment, even on someone else\'s application', () => {
    expect(canComment({ role: 'faculty', id: 'u1' }, app({ facultyId: 'u2' }))).toBe(false)
  })
  it('a chair/dean/ovcaa/etc. can comment on someone else\'s application', () => {
    expect(canComment({ role: 'chair', id: 'u1' }, app({ facultyId: 'u2' }))).toBe(true)
    expect(canComment({ role: 'ovcaa', id: 'u1' }, app({ facultyId: 'u2' }))).toBe(true)
  })
  it('a dual-role chair/dean cannot comment on their own application', () => {
    expect(canComment({ role: 'chair', id: 'u1' }, app({ facultyId: 'u1' }))).toBe(false)
  })
})

describe('canViewApplication — the detail-page gate', () => {
  it('the owner can always view their own application', () => {
    expect(canViewApplication({ role: 'faculty', id: 'fac_1' }, app(), '')).toBe(true)
  })
  it('a faculty member who is not the owner can never view it', () => {
    expect(canViewApplication({ role: 'faculty', id: 'someone-else' }, app(), '')).toBe(false)
  })
  it('admin can always view', () => {
    expect(canViewApplication({ role: 'admin', id: 'adm' }, app(), '')).toBe(true)
  })
  it('chair/dean are scoped the same as everywhere else', () => {
    const chair = { role: 'chair', id: 'u1', deptId: 'dep_is' }
    expect(canViewApplication(chair, app({ deptId: 'dep_is' }), 'College of ICS')).toBe(true)
    expect(canViewApplication(chair, app({ deptId: 'dep_math' }), 'College of ICS')).toBe(false)
  })
  it('ovcaa/capp/apc/bor can view anything (unscoped)', () => {
    for (const role of ['ovcaa', 'capp', 'apc', 'bor']) {
      expect(canViewApplication({ role, id: 'u1' }, app({ deptId: 'dep_math' }), '')).toBe(true)
    }
  })
})

describe('canReturn — who can send an application back', () => {
  it('mirrors availableAction, except drafts can never be returned', () => {
    expect(canReturn('dept_review', 'chair')).toBe(true)
    expect(canReturn('draft', 'faculty')).toBe(false)
  })
  it('a role with no action at that stage cannot return it', () => {
    expect(canReturn('capp_evaluation', 'chair')).toBe(false)
  })
})

describe('nextStage', () => {
  it('advances through the pipeline in order', () => {
    expect(nextStage('draft')).toBe('dept_review')
    expect(nextStage('bor_approval')).toBe('approved')
  })
  it('has no next stage past the terminal state or from an unknown stage', () => {
    expect(nextStage('approved')).toBeNull()
    expect(nextStage('returned')).toBeNull()
  })
})

describe('buildStepper', () => {
  it('marks everything before the current stage done, the rest pending', () => {
    const steps = buildStepper('capp_evaluation')
    const byKey = Object.fromEntries(steps.map((s) => [s.key, s.state]))
    expect(byKey.draft).toBe('done')
    expect(byKey.ovcaa_review).toBe('done')
    expect(byKey.capp_evaluation).toBe('current')
    expect(byKey.apc_review).toBe('pending')
  })
  it('treats an unrecognized/returned stage as all-pending', () => {
    const steps = buildStepper('returned')
    expect(steps.every((s) => s.state === 'pending')).toBe(true)
  })
})

describe('ROLES / DUAL_ROLES config sanity', () => {
  it('every workflow stage role (except the terminal null) is a real, non-legacy role', () => {
    for (const s of STAGES) {
      if (s.role === null) continue
      expect(ROLES[s.role]).toBeDefined()
      expect(ROLES[s.role].legacy).not.toBe(true)
    }
  })
  it('only chair and dean are dual (applicant + reviewer) roles', () => {
    expect(DUAL_ROLES.sort()).toEqual(['chair', 'dean'])
  })
})
