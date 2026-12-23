// =============================================================
//  SUPABASE ADAPTER
//  Maps the app's camelCase objects to the Postgres schema and
//  back. db.js keeps its synchronous in-memory API: on login we
//  bootstrap the cache from Supabase (fetchAll), and every
//  mutation is written through in the background (pushRow).
// =============================================================
import { createClient } from '@supabase/supabase-js'

const URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const MODE = import.meta.env.VITE_DATA_MODE // optional override: 'local'

// The single Supabase client for the whole app (services/supabaseClient.js
// re-exports it). One client = one auth session: two clients on the same
// storage key race each other's token refreshes ("Multiple GoTrueClient
// instances" warning).
// No global `Prefer: return=minimal` header: in supabase-js v2, insert()/
// upsert() already return no rows unless `.select()` is chained, so writes
// from roles without SELECT rights (e.g. anon inserting an access request)
// work by default — and a forced header would conflict with the
// `.select()` that documentService.js chains after its inserts.
export const supabase = URL && KEY ? createClient(URL, KEY) : null
export const isRemote = () => !!supabase && MODE !== 'local'

// ---------- row <-> app object mapping ----------
// Exported (not just used internally) so these pure transforms can be
// unit-tested for local/remote consistency without needing a live
// Supabase project — see remoteDb.test.js.
export const rowToUser = (r) => ({
  id: r.id, email: r.email, name: r.full_name, role: r.role,
  active: r.status !== 'inactive' && r.status !== 'suspended',
  deptId: r.dept_id, position: r.position, employeeId: r.employee_id,
  college: r.college || null,
  mustChangePassword: !!r.must_change_password,
  createdAt: r.created_at,
})
export const userToRow = (u) => ({
  id: u.id, email: u.email, full_name: u.name, role: u.role,
  status: u.active === false ? 'inactive' : 'active',
  dept_id: u.deptId || null, position: u.position || null, employee_id: u.employeeId || null,
  college: u.college || null,
  must_change_password: !!u.mustChangePassword,
})

export const rowToDept = (r) => ({ id: r.id, name: r.name, college: r.college })
export const deptToRow = (d) => ({ id: d.id, name: d.name, college: d.college || null })

export const rowToApp = (r) => ({
  id: r.id, facultyId: r.faculty_id, facultyName: r.faculty_name, employeeId: r.employee_id,
  deptId: r.dept_id, college: r.college,
  currentRank: r.current_rank, rankCategory: r.rank_category,
  academicYear: r.academic_year, stage: r.stage, status: r.application_status,
  previousPoints: Number(r.previous_points) || 0,
  previousByCriterion: r.previous_by_criterion || null,
  criteria: r.criteria || { edu: [], work: [], prod: [], ter: [], growth: [], inst: [], ext: [] },
  documents: r.documents || [], history: r.history || [],
  evaluatorComments: r.evaluator_comments || [], borResolution: r.bor_resolution,
  evaluationSnapshot: r.evaluation_snapshot || null,
  createdAt: r.created_at, submittedAt: r.submitted_at,
  privacyConsentAt: r.privacy_consent_at || null,
})
export const appToRow = (a) => ({
  id: a.id, faculty_id: a.facultyId, faculty_name: a.facultyName || null, employee_id: a.employeeId || null,
  dept_id: a.deptId || null, college: a.college || null,
  current_rank: a.currentRank || null, rank_category: a.rankCategory || null,
  promotion_type: a.rankCategory || null,
  academic_year: a.academicYear || null, stage: a.stage || 'draft', application_status: a.status || 'draft',
  previous_points: Number(a.previousPoints) || 0,
  previous_by_criterion: a.previousByCriterion || null,
  criteria: a.criteria || null, documents: a.documents || [], history: a.history || [],
  evaluator_comments: a.evaluatorComments || [], bor_resolution: a.borResolution || null,
  evaluation_snapshot: a.evaluationSnapshot || null,
  created_at: a.createdAt || new Date().toISOString(), submitted_at: a.submittedAt || null,
  privacy_consent_at: a.privacyConsentAt || null,
})

export const rowToNotif = (r) => ({
  id: r.id, userId: r.user_id, title: r.title, message: r.message,
  applicationId: r.related_entity_id, read: r.is_read, createdAt: r.created_at,
})
export const notifToRow = (n) => ({
  id: n.id, user_id: n.userId, title: n.title, message: n.message,
  related_entity_id: n.applicationId || null, is_read: !!n.read, created_at: n.createdAt,
})

export const rowToAudit = (r) => ({
  id: r.id, userId: r.user_id, userName: r.user_name || 'System',
  action: r.action, description: r.description, entityId: r.entity_id, createdAt: r.created_at,
})
export const auditToRow = (a) => ({
  id: a.id, user_id: a.userId || null, user_name: a.userName || null,
  action: a.action, description: a.description, entity_id: a.entityId || null, created_at: a.createdAt,
})

export const rowToAccessRequest = (r) => ({
  id: r.id, name: r.name, email: r.email, role: r.role, college: r.college,
  deptId: r.dept_id, departmentName: r.department_name, employeeId: r.employee_id, details: r.details, status: r.status,
  reason: r.reason, reviewedBy: r.reviewed_by, reviewedAt: r.reviewed_at, createdAt: r.created_at,
})
export const accessRequestToRow = (r) => ({
  id: r.id, name: r.name, email: r.email, role: r.role, college: r.college || null,
  dept_id: r.deptId || null, department_name: r.departmentName || null,
  employee_id: r.employeeId || null, details: r.details || null,
  status: r.status || 'pending', reason: r.reason || null,
  reviewed_by: r.reviewedBy || null, reviewed_at: r.reviewedAt || null, created_at: r.createdAt,
})

// ---------- bootstrap: pull everything this user may see ----------
export async function fetchAll(profile) {
  const isAdmin = profile.role === 'admin'
  const [users, depts, apps, notifs, audit, accessRequests] = await Promise.all([
    supabase.from('users').select('*'),
    supabase.from('departments').select('*').order('name'),
    supabase.from('promotion_applications').select('*').order('created_at', { ascending: false }),
    supabase.from('notifications').select('*').eq('user_id', profile.id),
    isAdmin ? supabase.from('audit_logs').select('*') : Promise.resolve({ data: [] }),
    isAdmin ? supabase.from('access_requests').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
  ])
  const firstError = [users, depts, apps, notifs, audit, accessRequests].find((r) => r.error)
  if (firstError) throw new Error('Failed to load data: ' + firstError.error.message)
  return {
    users: (users.data || []).map(rowToUser),
    departments: (depts.data || []).map(rowToDept),
    applications: (apps.data || []).map(rowToApp),
    notifications: (notifs.data || []).map(rowToNotif),
    audit: (audit.data || []).map(rowToAudit),
    accessRequests: (accessRequests.data || []).map(rowToAccessRequest),
  }
}

// ---------- write-through ----------
const MAPPERS = {
  users: { table: 'users', toRow: userToRow },
  applications: { table: 'promotion_applications', toRow: appToRow },
  notifications: { table: 'notifications', toRow: notifToRow },
  audit: { table: 'audit_logs', toRow: auditToRow },
  access_requests: { table: 'access_requests', toRow: accessRequestToRow },
  departments: { table: 'departments', toRow: deptToRow },
}

export function pushRow(cacheTable, obj, isNew = false) {
  const m = MAPPERS[cacheTable]
  if (!m) return
  const row = m.toRow(obj)
  // A genuinely new row must use plain insert(), not upsert(): upsert()
  // always emits an ON CONFLICT clause (DO UPDATE or, with
  // ignoreDuplicates, DO NOTHING), and Postgres requires SELECT privilege
  // on the table for *either* — regardless of Prefer:return — since it has
  // to check for a conflicting row either way. That breaks every create
  // from a role with no SELECT rights on the table (anon submitting an
  // access request; any non-admin logging an audit entry; notifying a
  // different user than yourself). Plain insert() has no ON CONFLICT
  // clause and never hits this. Updates keep using upsert() since those
  // callers already have the SELECT rights their own row's policy grants.
  const query = isNew ? supabase.from(m.table).insert(row) : supabase.from(m.table).upsert(row)
  query.then(({ error }) => {
    if (error) console.error(`[supabase] failed to save ${cacheTable}:`, error.message)
  })
}

// ---------- user creation (admin "Add user") ----------
// Uses a secondary client so the admin's own session is not replaced
// by the new account's session.
export async function createAuthUser({ email, password, name, role, deptId, college, position, employeeId, mustChangePassword = true }) {
  const temp = createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'isrp-admin-signup' } })
  const { data, error } = await temp.auth.signUp({
    email, password,
    options: {
      data: {
        name, role: role || 'faculty', dept_id: deptId || '', college: college || '',
        position: position || '', employee_id: employeeId || '',
        must_change_password: mustChangePassword,
      },
    },
  })
  if (error) throw new Error(error.message)
  if (!data.user) throw new Error('Sign-up did not return a user.')
  return {
    id: data.user.id, email, name, role: role || 'faculty',
    deptId: deptId || null, college: college || null, position: position || '', employeeId: employeeId || '',
    mustChangePassword, active: true, createdAt: new Date().toISOString(),
  }
}

// ---------- own-password change (Supabase hashes it server-side) ----------
export async function changeAuthPassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw new Error(error.message)
}
