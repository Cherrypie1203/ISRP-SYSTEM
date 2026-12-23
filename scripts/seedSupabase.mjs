// =============================================================
//  SUPABASE DEMO-ACCOUNT SEEDER
//  Creates the nine demo accounts as real Supabase Auth users.
//  The on_auth_user_created trigger (migration 004) builds each
//  profile row in public.users from the signup metadata.
//
//  Prerequisites:
//   1. All migrations (001–011) applied to the project.
//   2. Keep "Confirm email" ON for production. Each account must
//      confirm by e-mail, or be confirmed by an admin under
//      Dashboard → Authentication → Users. See docs/DEPLOYMENT.md.
//
//  Run:  node scripts/seedSupabase.mjs
// =============================================================
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'

// -- read .env (no dotenv dependency) --
const env = {}
for (const line of readFileSync(new URL('../.env', import.meta.url), 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.+?)\s*$/)
  if (m) env[m[1]] = m[2]
}
const URL_ = env.VITE_SUPABASE_URL
const KEY = env.VITE_SUPABASE_ANON_KEY
if (!URL_ || !KEY) throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY missing from .env')

const supabase = createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false } })

const PASSWORD = 'demo1234'
const DEPT = {
  dep_is: 'a1000000-0000-4000-8000-000000000001',
  dep_cs: 'a1000000-0000-4000-8000-000000000002',
  dep_math: 'a1000000-0000-4000-8000-000000000003',
  dep_eng: 'a1000000-0000-4000-8000-000000000004',
}

const USERS = [
  { email: 'jogie.vistal@msumarawi.edu.ph', name: 'Jogie A. Vistal', role: 'faculty', dept_id: DEPT.dep_is, position: 'Assistant Professor IV', employee_id: '15242' },
  { email: 'cherrymaelandia720@gmail.com', name: 'Cherry Mae T. Landia', role: 'faculty', dept_id: DEPT.dep_is, position: 'Instructor III', employee_id: '20114' },
  { email: 'amina.dimaporo@msumarawi.edu.ph', name: 'Amina H. Dimaporo', role: 'faculty', dept_id: DEPT.dep_math, position: 'Associate Professor II', employee_id: '18233' },
  { email: 'chair.is@msumarawi.edu.ph', name: 'IS Department Chairperson', role: 'chair', dept_id: DEPT.dep_is, position: 'Chairperson, Department of Information Sciences' },
  { email: 'dean.cics@msumarawi.edu.ph', name: 'Prof. Almayrah A. Tiburon', role: 'dean', dept_id: DEPT.dep_is, position: 'Dean, College of Information and Computing Sciences' },
  { email: 'ovcaa.staff@msumarawi.edu.ph', name: 'Dr. Nida A. Ilupa', role: 'ovcaa', position: 'Special Assistant, OVCAA' },
  { email: 'capp.chair@msumarawi.edu.ph', name: 'Dr. Amerkhan G. Cabaro', role: 'capp', position: 'Vice Chancellor, OVCAA — Chairman, CAPP' },
  { email: 'apc.usapp@msumarawi.edu.ph', name: 'Dr. Samsia P. Dumrang', role: 'apc', position: 'AVCAA — APC / USAPP' },
  { email: 'bor.secretary@msumarawi.edu.ph', name: 'Atty. Norsary S. Mamad', role: 'bor', position: 'Secretary, Board of Regents' },
  { email: 'admin@msumarawi.edu.ph', name: 'System Administrator', role: 'admin', position: 'ICT / Records Administrator' },
]

// -- preflight: migration 004 must be applied (departments.college exists) --
{
  const { error } = await supabase.from('departments').select('college').limit(1)
  if (error) {
    console.error('Preflight failed:', error.message)
    console.error('=> Run supabase/migrations/004_app_integration.sql in the SQL Editor first.')
    process.exit(1)
  }
}

let ok = 0, skipped = 0, failed = 0
for (const u of USERS) {
  const { data, error } = await supabase.auth.signUp({
    email: u.email,
    password: PASSWORD,
    options: { data: { name: u.name, role: u.role, dept_id: u.dept_id || '', position: u.position || '', employee_id: u.employee_id || '', must_change_password: true } },
  })
  if (error) {
    if (/already registered/i.test(error.message)) { console.log(`= ${u.email} (already exists)`); skipped++ }
    else { console.error(`x ${u.email}: ${error.message}`); failed++ }
    continue
  }
  // Supabase returns a user with empty identities when the email already exists
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    console.log(`= ${u.email} (already exists)`); skipped++
  } else {
    console.log(`+ ${u.email} (${u.role})${data.session ? '' : ' — awaiting email confirmation'}`)
    ok++
  }
}

console.log(`\nDone: ${ok} created, ${skipped} already existed, ${failed} failed. Password for all: ${PASSWORD}`)
console.log('If accounts are "awaiting email confirmation", disable Confirm email in')
console.log('Authentication -> Sign In / Up, or confirm them manually under Authentication -> Users.')
