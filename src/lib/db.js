// =============================================================
//  DATA STORE FACADE
//  Two backends behind one synchronous API:
//   - local   : localStorage, seeded with demo data (offline demo)
//   - supabase: in-memory cache bootstrapped at login from
//               Postgres; every mutation writes through async.
//  Mode: supabase when VITE_SUPABASE_URL/ANON_KEY are set
//  (override with VITE_DATA_MODE=local for offline demos).
// =============================================================
import { buildSeed, DEMO_PASSWORD, DEPTS } from '../data/seed.js'
import { isRemote, fetchAll, pushRow } from './remoteDb.js'
import { STAGES } from './workflow.js'

export const REMOTE = isRemote()

const KEY = 'isrp_db_v2'
const EMPTY = { users: [], departments: [], applications: [], notifications: [], audit: [], accessRequests: [] }

let cache = null

function load() {
  if (cache) return cache
  if (REMOTE) return EMPTY // not bootstrapped yet (pre-login) — render nothing
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      cache = JSON.parse(raw)
      if (migrate(cache)) persistLocal()
      return cache
    }
  } catch (e) { /* ignore */ }
  cache = buildSeed()
  persistLocal()
  return cache
}

// Upgrade previously-persisted local databases in place:
// the merged "dept" role split into Department Chairperson + College Dean.
function migrate(db) {
  let changed = false
  ;(db.users || []).forEach((u) => {
    if (u.role === 'dept') { u.role = 'dean'; changed = true }
  })
  if (db.users?.length && !db.users.some((u) => u.role === 'chair')) {
    db.users.push({
      id: 'usr_chair', email: 'chair.is@msumarawi.edu.ph', password: DEMO_PASSWORD,
      name: 'IS Department Chairperson', role: 'chair', deptId: 'dep_is',
      position: 'Chairperson, Department of Information Sciences', active: true,
      createdAt: new Date().toISOString(),
    })
    changed = true
  }
  // Bring the department list up to date with the real MSU org chart
  // (seed.js's DEPTS, matching supabase/migrations/007) — merge by id so
  // any departments an admin has since created via addDepartment() are
  // kept, not overwritten. Without this, a browser that already had demo
  // data persisted before DEPTS grew from 4 to ~59 departments would stay
  // stuck on the old, incomplete list forever (buildSeed() only runs for
  // a *fresh* localStorage, migrate() runs on every load after that).
  db.departments = db.departments || []
  DEPTS.forEach((d) => {
    const existing = db.departments.find((x) => x.id === d.id)
    if (!existing) { db.departments.push({ ...d }); changed = true }
    else if (existing.name !== d.name || existing.college !== d.college) {
      existing.name = d.name; existing.college = d.college; changed = true
    }
  })
  // Applications and users carry their own copy of the college name. Those
  // saved before the "College of " prefix was dropped would never match a
  // dean's (now unprefixed) college, locking the dean out of them — so
  // re-derive from the department where possible, else strip the prefix.
  const fixCollege = (row) => {
    if (!row?.college) return
    const fixed = db.departments.find((x) => x.id === row.deptId)?.college
      || row.college.replace(/^College of /, '')
    if (fixed !== row.college) { row.college = fixed; changed = true }
  }
  ;(db.applications || []).forEach(fixCollege)
  ;(db.users || []).forEach(fixCollege)
  return changed
}

function persistLocal() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cache))
  } catch (e) { console.error('Persist failed', e) }
}

// Called by auth after sign-in (remote) — fills the cache from Supabase.
export async function bootstrap(profile) {
  if (!REMOTE) { load(); return }
  cache = await fetchAll(profile)
}

export function clearCache() {
  if (REMOTE) cache = null
}

// Persist one changed row: localStorage snapshot in local mode,
// background write to Supabase in remote mode. `isNew` must be true for a
// genuinely brand-new row (never call with an existing row's id) — Postgres
// requires SELECT privilege on a table for *any* `ON CONFLICT` clause
// (which upsert() always uses, `DO UPDATE` or `DO NOTHING`), regardless of
// what the caller actually reads back. That silently breaks every insert
// from a role with no SELECT rights on the table — e.g. anon submitting an
// access request (by design, only admins may read that table), or any
// non-admin logging an audit entry (only admins may read audit_logs), or
// notifying a *different* user (notifications' SELECT policy only covers
// your own rows). A plain insert() has no ON CONFLICT clause and sidesteps
// this entirely, so real creates must use it — see pushRow() in remoteDb.js.
function sync(tableName, row, isNew = false) {
  if (REMOTE) pushRow(tableName, row, isNew)
  else persistLocal()
}

export function resetDatabase() {
  if (REMOTE) return cache // seed reset is a local-demo feature only
  cache = buildSeed()
  persistLocal()
  return cache
}

export const uid = (p = 'id') =>
  REMOTE && globalThis.crypto?.randomUUID
    ? crypto.randomUUID()
    : p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)

// ---------- Generic accessors ----------
function table(name) {
  const db = load()
  if (!db[name]) db[name] = []
  return db[name]
}

// ---------- Users ----------
export const getUsers = () => [...table('users')]
export const getUserById = (id) => table('users').find((u) => u.id === id)
export const getUserByEmail = (email) =>
  table('users').find((u) => u.email.toLowerCase() === String(email).toLowerCase())

// Remote mode returns a Promise (auth account is created in Supabase);
// local mode stays synchronous. Callers should `await Promise.resolve(...)`.
export function addUser(u) {
  if (REMOTE) {
    return import('./remoteDb.js').then(async ({ createAuthUser }) => {
      const user = await createAuthUser(u)
      table('users').push(user) // profile row is created by the DB trigger
      return user
    })
  }
  const user = { id: uid('usr'), active: true, createdAt: new Date().toISOString(), ...u }
  table('users').push(user); persistLocal(); return user
}
export function updateUser(id, patch) {
  const u = getUserById(id); if (!u) return null
  Object.assign(u, patch); sync('users', u); return u
}

// Change the signed-in user's own password. Supabase mode: the new
// password is bcrypt-hashed server-side by Supabase Auth. Local mode:
// demo-only plain field. Clears the first-login must-change flag.
export async function changeOwnPassword(user, newPassword) {
  if (REMOTE) {
    const { changeAuthPassword } = await import('./remoteDb.js')
    await changeAuthPassword(newPassword)
    updateUser(user.id, { mustChangePassword: false })
    return
  }
  updateUser(user.id, { password: newPassword, mustChangePassword: false })
}

// ---------- Access requests (self-registration) ----------
// A request holds the *desired* role; the actual role is only assigned
// when an admin approves and the account is created.
export const getAccessRequests = () =>
  [...table('accessRequests')].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
export const getOpenAccessRequestByEmail = (email) =>
  table('accessRequests').find((r) =>
    r.email.toLowerCase() === String(email).toLowerCase() && (r.status === 'pending' || r.status === 'deferred'))
export function addAccessRequest(req) {
  const r = { id: uid('req'), status: 'pending', createdAt: new Date().toISOString(), ...req }
  table('accessRequests').push(r); sync('access_requests', r, true); return r
}
export function updateAccessRequest(id, patch) {
  const r = table('accessRequests').find((x) => x.id === id); if (!r) return null
  Object.assign(r, patch); sync('access_requests', r); return r
}

// ---------- Departments ----------
export const getDepartments = () => [...table('departments')]
export const getDepartmentById = (id) => table('departments').find((d) => d.id === id)
export const getDepartmentsByCollege = (college) => table('departments').filter((d) => d.college === college)
// Used when an admin approves a chair access request for a department that
// isn't in the picker yet (e.g. a college with no seeded departments) —
// creates it once, matched by name+college so re-approving never duplicates.
export function addDepartment(name, college) {
  const existing = table('departments').find((d) => d.name === name && d.college === college)
  if (existing) return existing
  const dept = { id: uid('dep'), name, college }
  table('departments').push(dept); sync('departments', dept, true); return dept
}
// Resolve the college a user belongs to (via their department, or the
// college stored on accounts created from access requests).
export const getUserCollege = (u) => getDepartmentById(u?.deptId)?.college || u?.college || ''

// ---------- Applications ----------
export const getApplications = () => [...table('applications')]
export const getApplicationById = (id) => table('applications').find((a) => a.id === id)
export const getApplicationsByFaculty = (facultyId) =>
  table('applications').filter((a) => a.facultyId === facultyId)

export function addApplication(a) {
  const app = {
    id: uid('app'),
    stage: 'draft',
    status: 'draft',
    createdAt: new Date().toISOString(),
    submittedAt: null,
    previousPoints: 0,
    criteria: { edu: [], work: [], prod: [], ter: [], growth: [], inst: [], ext: [] },
    documents: [],
    history: [],
    evaluatorComments: [],
    borResolution: null,
    ...a,
  }
  table('applications').push(app); sync('applications', app, true); return app
}
export function updateApplication(id, patch) {
  const a = getApplicationById(id); if (!a) return null
  Object.assign(a, patch); sync('applications', a); return a
}
export function saveApplication(app) {
  const i = table('applications').findIndex((a) => a.id === app.id)
  if (i >= 0) table('applications')[i] = app
  sync('applications', app); return app
}

// ---------- Notifications ----------
export const getNotifications = (userId) =>
  table('notifications').filter((n) => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
export function addNotification(userId, title, message, applicationId = null) {
  const n = { id: uid('ntf'), userId, title, message, applicationId, read: false, createdAt: new Date().toISOString() }
  table('notifications').push(n); sync('notifications', n, true); return n
}
export function markNotificationRead(id) {
  const n = table('notifications').find((x) => x.id === id)
  if (n) { n.read = true; sync('notifications', n) }
}
export function markAllRead(userId) {
  table('notifications').forEach((n) => {
    if (n.userId === userId && !n.read) { n.read = true; sync('notifications', n) }
  })
}

// Notify every holder of the role responsible for the stage an application
// just entered — scoped the same way the dashboard/queue already scope
// their view (chair by department, dean by college, everyone else
// system-wide). Shared by the initial submit (useApplicationForm.js) and
// every later advance (ApplicationDetailPage.jsx) so both paths notify
// reviewers identically instead of only the applicant hearing anything.
export function notifyReviewersForStage(stageKey, app) {
  const roleForStage = STAGES.find((s) => s.key === stageKey)?.role
  if (!roleForStage) return
  getUsers()
    .filter((u) => {
      if (u.role !== roleForStage) return false
      if (roleForStage === 'chair') return u.deptId === app.deptId
      if (roleForStage === 'dean') return getUserCollege(u) === app.college
      return true
    })
    .forEach((r) => addNotification(r.id, 'Application awaiting your review', `${app.facultyName}'s application (${app.rankCategory}) is now awaiting your review.`, app.id))
}

// ---------- Audit log ----------
export const getAudit = () =>
  [...table('audit')].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
export function logAudit(user, action, description, entityId = null) {
  const e = {
    id: uid('aud'),
    userId: user?.id || null,
    userName: user?.name || 'System',
    action, description, entityId,
    createdAt: new Date().toISOString(),
  }
  table('audit').push(e); sync('audit', e, true); return e
}
