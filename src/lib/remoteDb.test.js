// Validates that the Supabase row <-> app-object mappers are lossless for
// the fields the rest of the app actually reads, and that this
// environment (no VITE_SUPABASE_URL/ANON_KEY set) correctly resolves to
// local mode — see [[isrp-project-state]] / [[isrp-document-access-model]]
// memory: this app's real demo mode is local-storage, not Supabase.
import { describe, it, expect } from 'vitest'
import {
  supabase, isRemote,
  rowToUser, userToRow, rowToDept, deptToRow, rowToApp, appToRow,
  rowToNotif, notifToRow, rowToAudit, auditToRow,
  rowToAccessRequest, accessRequestToRow,
} from './remoteDb.js'

describe('local vs remote mode resolution', () => {
  // Whether `supabase` itself is null depends on whether VITE_SUPABASE_URL/
  // ANON_KEY are set in .env — that varies by machine/environment. The
  // invariant that actually matters, and that must hold everywhere, is
  // isRemote(): VITE_DATA_MODE=local must force local mode even when a
  // Supabase project *is* configured, so the app never silently starts
  // talking to a half-wired remote project (see [[isrp-project-state]] /
  // [[isrp-document-access-model]] memory on this app's local-first setup).
  it('resolves isRemote() to false whenever VITE_DATA_MODE=local is set, regardless of Supabase credentials', () => {
    if (import.meta.env.VITE_DATA_MODE === 'local') {
      expect(isRemote()).toBe(false)
    } else {
      // No override present — remote mode should only turn on when both
      // Supabase env vars are actually configured.
      expect(isRemote()).toBe(!!supabase)
    }
  })
  it('supabase client is only constructed when both URL and anon key are present', () => {
    const hasCreds = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
    expect(!!supabase).toBe(hasCreds)
  })
})

describe('user row <-> app object mapping', () => {
  it('round-trips the fields db.js and the UI actually depend on', () => {
    const appUser = {
      id: 'u1', email: 'chair.is@msumarawi.edu.ph', name: 'IS Chairperson', role: 'chair',
      active: true, deptId: 'dep_is', position: 'Chairperson', employeeId: '12345', mustChangePassword: false,
    }
    const row = userToRow(appUser)
    const roundTripped = rowToUser({ ...row, created_at: '2026-01-01T00:00:00Z' })
    expect(roundTripped.id).toBe(appUser.id)
    expect(roundTripped.email).toBe(appUser.email)
    expect(roundTripped.name).toBe(appUser.name)
    expect(roundTripped.role).toBe(appUser.role)
    expect(roundTripped.deptId).toBe(appUser.deptId)
    expect(roundTripped.active).toBe(true)
  })
  it('an inactive/suspended status maps back to active: false', () => {
    expect(rowToUser({ status: 'inactive' }).active).toBe(false)
    expect(rowToUser({ status: 'suspended' }).active).toBe(false)
    expect(rowToUser({ status: 'active' }).active).toBe(true)
  })
  it('a deactivated app user serializes to status "inactive"', () => {
    expect(userToRow({ active: false }).status).toBe('inactive')
    expect(userToRow({ active: true }).status).toBe('active')
  })
  it('round-trips a college-scoped user (dean) with no deptId', () => {
    // Deans aren't tied to one department — college must survive the round
    // trip on its own, independent of dept_id (see migration 007: users
    // needed a direct `college` column for exactly this case).
    const dean = { id: 'u2', email: 'dean.cics@msumarawi.edu.ph', name: 'Dean', role: 'dean', active: true, college: 'Information and Computing Sciences' }
    const back = rowToUser(userToRow(dean))
    expect(back.college).toBe('Information and Computing Sciences')
    expect(back.deptId).toBeFalsy()
  })
})

describe('department row mapping', () => {
  it('passes through id/name/college unchanged', () => {
    const row = { id: 'd1', name: 'Department of Information Sciences', college: 'College of ICS' }
    expect(rowToDept(row)).toEqual(row)
  })
  it('round-trips a newly-created department', () => {
    const dept = { id: 'd2', name: 'Nursing Department', college: 'Health Sciences' }
    expect(rowToDept(deptToRow(dept))).toEqual(dept)
  })
})

describe('application row <-> app object mapping', () => {
  const appObj = {
    id: 'a1', facultyId: 'u1', facultyName: 'Jane Doe', employeeId: '999',
    deptId: 'dep_is', college: 'College of ICS',
    currentRank: 'Assistant Professor IV', rankCategory: 'Associate Professor',
    academicYear: 'AY 2025-2026', stage: 'capp_evaluation', status: 'under_review',
    previousPoints: 0, previousByCriterion: { edu: 5, work: 0, prod: 0, ter: 0, growth: 0, inst: 0, ext: 0 },
    criteria: { edu: [{ id: 'i1', points: 10 }], work: [], prod: [], ter: [], growth: [], inst: [], ext: [] },
    documents: [{ id: 'd1', name: 'TOR.pdf', itemId: 'i1' }],
    history: [{ id: 'h1', stage: 'draft', action: 'created' }],
    evaluatorComments: [{ id: 'c1', text: 'looks good' }],
    borResolution: null,
    createdAt: '2026-01-01T00:00:00Z', submittedAt: '2026-01-02T00:00:00Z',
  }

  it('round-trips every field the app relies on', () => {
    const row = appToRow(appObj)
    const back = rowToApp(row)
    expect(back).toMatchObject({
      id: appObj.id, facultyId: appObj.facultyId, facultyName: appObj.facultyName,
      deptId: appObj.deptId, college: appObj.college,
      currentRank: appObj.currentRank, rankCategory: appObj.rankCategory,
      stage: appObj.stage, status: appObj.status,
      previousPoints: appObj.previousPoints, previousByCriterion: appObj.previousByCriterion,
      criteria: appObj.criteria, documents: appObj.documents, history: appObj.history,
      evaluatorComments: appObj.evaluatorComments,
    })
  })

  it('preserves per-criterion document linking (itemId) through the round trip', () => {
    const back = rowToApp(appToRow(appObj))
    expect(back.documents[0].itemId).toBe('i1')
  })

  it('defaults documents/history/comments to empty arrays, and criteria to the full blank shape, for a fresh row', () => {
    const back = rowToApp({ id: 'a2' })
    expect(back.documents).toEqual([])
    expect(back.history).toEqual([])
    expect(back.evaluatorComments).toEqual([])
    expect(Object.keys(back.criteria).sort()).toEqual(['edu', 'ext', 'growth', 'inst', 'prod', 'ter', 'work'])
  })

  it('a missing stage defaults to draft when serializing to a row', () => {
    expect(appToRow({}).stage).toBe('draft')
  })

  it('round-trips the Data Privacy consent timestamp (FR-2.9), null when absent', () => {
    const at = '2026-01-02T00:00:00Z'
    expect(rowToApp(appToRow({ ...appObj, privacyConsentAt: at })).privacyConsentAt).toBe(at)
    expect(appToRow(appObj).privacy_consent_at).toBeNull()
    expect(rowToApp({ id: 'a3' }).privacyConsentAt).toBeNull()
  })
})

describe('notification and audit row mapping', () => {
  it('round-trips a notification', () => {
    const n = { id: 'n1', userId: 'u1', title: 'Hi', message: 'msg', applicationId: 'a1', read: false, createdAt: '2026-01-01' }
    const back = rowToNotif(notifToRow(n))
    expect(back).toMatchObject({ id: 'n1', userId: 'u1', title: 'Hi', message: 'msg', applicationId: 'a1', read: false })
  })
  it('round-trips an audit entry', () => {
    const a = { id: 'aud1', userId: 'u1', userName: 'Jane', action: 'SUBMIT', description: 'did a thing', entityId: 'a1', createdAt: '2026-01-01' }
    const back = rowToAudit(auditToRow(a))
    expect(back).toMatchObject(a)
  })
  it('an audit row with no user_name falls back to "System"', () => {
    expect(rowToAudit({}).userName).toBe('System')
  })
})

describe('access request row <-> app object mapping', () => {
  it('round-trips a freshly-submitted pending request', () => {
    const r = {
      id: 'req1', name: 'Juan Dela Cruz', email: 'juan@msumarawi.edu.ph', role: 'chair',
      college: 'College of Information and Computing Sciences', deptId: 'dep_is',
      employeeId: '15242', details: 'New chair appointment', status: 'pending', createdAt: '2026-01-01',
    }
    const back = rowToAccessRequest(accessRequestToRow(r))
    expect(back).toMatchObject(r)
    expect(back.reviewedBy).toBeNull()
    expect(back.reviewedAt).toBeNull()
    expect(back.reason).toBeNull()
  })
  it('round-trips a chair request naming a department that is not in the system yet', () => {
    const r = {
      id: 'req3', name: 'Dr. Bai', email: 'bai@msumarawi.edu.ph', role: 'chair',
      college: 'Health Sciences', deptId: null, departmentName: 'Department of Midwifery',
      employeeId: '30021', details: '', status: 'pending', createdAt: '2026-01-01',
    }
    const back = rowToAccessRequest(accessRequestToRow(r))
    expect(back.deptId).toBeFalsy()
    expect(back.departmentName).toBe('Department of Midwifery')
  })
  it('round-trips a reviewed (rejected) request', () => {
    const r = {
      id: 'req2', name: 'Ana Reyes', email: 'ana@gmail.com', role: 'faculty', college: 'College of Natural Sciences and Mathematics',
      employeeId: '99001', details: null, status: 'rejected', reason: 'Could not verify employee ID',
      reviewedBy: 'System Administrator', reviewedAt: '2026-01-02', createdAt: '2026-01-01',
    }
    const back = rowToAccessRequest(accessRequestToRow(r))
    expect(back).toMatchObject(r)
  })
})
