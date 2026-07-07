// =============================================================
//  SEED DATA
//  Demo accounts (one per role), departments, and sample
//  applications — including the official "Vistal 2022"
//  evaluation, which reproduces a grand total of 131.99
//  (Associate Professor IV) when scored by the engine.
// =============================================================

import { CRITERIA } from './isrpConfig.js'

const now = new Date()
const iso = (daysAgo = 0) => new Date(now.getTime() - daysAgo * 86400000).toISOString()
let _c = 0
const cid = () => 'c' + (++_c).toString(36) + Date.now().toString(36).slice(-3)

// password for ALL demo accounts:
export const DEMO_PASSWORD = 'demo1234'

// Full MSU Main department list (real org chart), matching
// supabase/migrations/007_departments_and_college_scoping.sql —
// `college` values are the bare strings from data/colleges.js
// (no "College of " prefix), so local and remote mode resolve
// the same user's college identically.
export const DEPTS = [
  { id: 'dep_is', name: 'Information Sciences Department', college: 'Information and Computing Sciences' },
  { id: 'dep_cs', name: 'Computing Sciences Department', college: 'Information and Computing Sciences' },
  { id: 'dep_math', name: 'Mathematics Department', college: 'Natural Sciences and Mathematics' },
  { id: 'dep_eng', name: 'English Department', college: 'Social Sciences and Humanities' },
  // Agriculture
  { id: 'dep_agribusiness', name: 'Agribusiness Management Department', college: 'Agriculture' },
  { id: 'dep_agri_ext', name: 'Agricultural Education & Extension Department', college: 'Agriculture' },
  { id: 'dep_animal_sci', name: 'Animal Science Department', college: 'Agriculture' },
  { id: 'dep_grad_coa', name: 'Graduate (COA)', college: 'Agriculture' },
  { id: 'dep_plant_sci', name: 'Plant Science Department', college: 'Agriculture' },
  // Business Administration and Accountancy
  { id: 'dep_accountancy', name: 'Accountancy Department', college: 'Business Administration and Accountancy' },
  { id: 'dep_economics', name: 'Economics Department', college: 'Business Administration and Accountancy' },
  { id: 'dep_grad_cbaa', name: 'Graduate (CBAA)', college: 'Business Administration and Accountancy' },
  { id: 'dep_management', name: 'Management Department', college: 'Business Administration and Accountancy' },
  { id: 'dep_marketing', name: 'Marketing Department', college: 'Business Administration and Accountancy' },
  // Education
  { id: 'dep_elem_teaching', name: 'Elementary Teaching Department', college: 'Education' },
  { id: 'dep_grad_ced', name: 'Graduate (CED)', college: 'Education' },
  { id: 'dep_home_econ', name: 'Home Economics Department', college: 'Education' },
  { id: 'dep_sec_teaching', name: 'Secondary Teaching Department', college: 'Education' },
  // Engineering
  { id: 'dep_agri_eng', name: 'Agricultural Engineering Department', college: 'Engineering' },
  { id: 'dep_chem_eng', name: 'Chemical Engineering Department', college: 'Engineering' },
  { id: 'dep_civil_eng', name: 'Civil Engineering Department', college: 'Engineering' },
  { id: 'dep_eee', name: 'Electrical & Electronic Engineering Department', college: 'Engineering' },
  { id: 'dep_mech_eng', name: 'Mechanical Engineering Department', college: 'Engineering' },
  // Division of Engineering Technology
  { id: 'dep_grad_det', name: 'Graduate (Division of Engineering Technology)', college: 'Division of Engineering Technology' },
  { id: 'dep_metal', name: 'Metal Department', college: 'Division of Engineering Technology' },
  { id: 'dep_wood', name: 'Wood Department', college: 'Division of Engineering Technology' },
  // Fisheries and Aquatic Sciences
  { id: 'dep_fisheries', name: 'Fisheries Department', college: 'Fisheries and Aquatic Sciences' },
  { id: 'dep_fisheries_tech', name: 'Fisheries Technology', college: 'Fisheries and Aquatic Sciences' },
  // Forestry and Environmental Studies
  { id: 'dep_env_studies', name: 'Environmental Studies Department', college: 'Forestry and Environmental Studies' },
  { id: 'dep_forestry', name: 'Forestry Department', college: 'Forestry and Environmental Studies' },
  { id: 'dep_grad_cfes', name: 'Graduate (CFES)', college: 'Forestry and Environmental Studies' },
  // Health Sciences
  { id: 'dep_grad_chs', name: 'Graduate (CHS)', college: 'Health Sciences' },
  { id: 'dep_nursing', name: 'Nursing Department', college: 'Health Sciences' },
  // Hospitality and Tourism Management
  { id: 'dep_hospitality', name: 'Hospitality Management Department', college: 'Hospitality and Tourism Management' },
  { id: 'dep_tourism', name: 'Tourism Management Department', college: 'Hospitality and Tourism Management' },
  // King Faisal Center for Islamic, Arabic and Asian Studies
  { id: 'dep_grad_kfciaas', name: 'Graduate (KFCIAAS)', college: 'King Faisal Center for Islamic, Arabic and Asian Studies' },
  { id: 'dep_intl_relations', name: 'International Relations Department', college: 'King Faisal Center for Islamic, Arabic and Asian Studies' },
  { id: 'dep_islamic_studies', name: 'Islamic Studies Department', college: 'King Faisal Center for Islamic, Arabic and Asian Studies' },
  { id: 'dep_teaching_arabic', name: 'Teaching Arabic Department', college: 'King Faisal Center for Islamic, Arabic and Asian Studies' },
  // Law and Medicine: single-unit colleges, one department each
  { id: 'dep_law', name: 'Law Department', college: 'Law College/Department' },
  { id: 'dep_medicine', name: 'Medicine Department', college: 'Medicine College/Department' },
  // Natural Sciences and Mathematics
  { id: 'dep_biology', name: 'Biology Department', college: 'Natural Sciences and Mathematics' },
  { id: 'dep_chemistry', name: 'Chemistry Department', college: 'Natural Sciences and Mathematics' },
  { id: 'dep_grad_cnsm', name: 'Graduate (CNSM)', college: 'Natural Sciences and Mathematics' },
  { id: 'dep_physics', name: 'Physics Department', college: 'Natural Sciences and Mathematics' },
  // Public Affairs
  { id: 'dep_grad_studies_cpa', name: 'Graduate Studies', college: 'Public Affairs' },
  { id: 'dep_public_admin', name: 'Public Administration Department', college: 'Public Affairs' },
  { id: 'dep_social_work', name: 'Social Work Department', college: 'Public Affairs' },
  { id: 'dep_sustainable_dev', name: 'Sustainable Community Development Department', college: 'Public Affairs' },
  // Social Sciences and Humanities
  { id: 'dep_comm_media', name: 'Communication & Media Studies Department', college: 'Social Sciences and Humanities' },
  { id: 'dep_filipino', name: 'Filipino Department', college: 'Social Sciences and Humanities' },
  { id: 'dep_history', name: 'History Department', college: 'Social Sciences and Humanities' },
  { id: 'dep_lis', name: 'Library and Information Science Department', college: 'Social Sciences and Humanities' },
  { id: 'dep_philosophy', name: 'Philosophy Department', college: 'Social Sciences and Humanities' },
  { id: 'dep_polsci', name: 'Political Science Department', college: 'Social Sciences and Humanities' },
  { id: 'dep_psychology', name: 'Psychology Department', college: 'Social Sciences and Humanities' },
  { id: 'dep_sociology', name: 'Sociology Department', college: 'Social Sciences and Humanities' },
  // Sports, Physical Education and Recreation
  { id: 'dep_phys_ed', name: 'Physical Education Department', college: 'Sports, Physical Education and Recreation' },
  { id: 'dep_grad_studies_sports', name: 'Graduate Studies Department', college: 'Sports, Physical Education and Recreation' },
]

function item(code, description, points, extra = {}) {
  return { id: cid(), code, description, details: extra.details || '', date: extra.date || '', points, validated: true, remarks: extra.remarks || '' }
}

// ----- Vistal sample criteria (sums reproduce the official totals) -----
const vistalCriteria = {
  edu: [
    item('1B1-b', "Master's degree — MSIT, MSU-IIT", 45, { date: '2019-06-13' }),
    item('1B1-e', "Bachelor's degree — BSIT, MSU-Marawi", 25, { date: '2009-04-04' }),
    item('1C',    'Scholastic performance / GPA within specialization', 5),
  ],
  work: [
    item('2A1', 'Teaching service — MSU-Marawi (Jun–Dec 2020)', 2.6578),
    item('2A1', 'Teaching service — MSU-Marawi (2021)', 5.0005),
    item('2A1', 'Teaching service — MSU-Marawi (2022)', 5.0005),
    item('2F',  'Unbroken service at MSU (per 5 years)', 5),
  ],
  prod: [
    item('3A2-a', 'Journal article — "A User Acceptance Framework for the Online TER System" (IJMRAS Vol.05:02)', 7.5, { date: '2022' }),
    item('3B2',   'Unpublished research — Abstract, ICASEM-2022, Telangana, India', 5, { date: '2022-11-18' }),
    item('3B2',   'Unpublished research — Abstract, ICDXA-2020, Kuala Lumpur', 5, { date: '2020-01-14' }),
    item('3F',    'Papers read / posters presented (credited)', 7.5),
  ],
  ter: [
    item('4A', 'TER 2018–2019, 2nd Sem — 88.00 (Very Satisfactory)', 2.60056),
    item('4A', 'TER 2019–2020, 1st Sem — 84.75 (Satisfactory)', 1.9509),
  ],
  growth: [
    item('5C',  'Training programs (4 × 1.032, max 1/yr)', 4.128),
    item('5H2', 'Seminars / workshops / conferences — National (max 3/yr)', 14),
    item('5H1', 'Seminars / workshops — International', 2),
  ],
  inst: [
    item('6A3-b', 'Undergraduate Program Adviser (5 programs)', 22.65),
    item('6A5-c', 'Undergraduate Thesis — Adviser (3) & Panel (6)', 6),
    item('6A1/6A2', 'Standing & Ad-hoc committee memberships', 6.75),
    item('6B4', 'Manpower training — Resource person / lecturer', 2),
    item('6C5-R', 'Information program / MSU-SASE Examiner', 7),
  ],
  ext: [
    item('7A2L', 'Extension & Community Program — Marawi City NHS, Training on IT Tools (Local)', 1, { date: '2022-02-07' }),
  ],
}

function makeHistory(stages) {
  return stages.map((s, i) => ({
    id: cid(), stage: s.stage, action: s.action, actor: s.actor, role: s.role,
    note: s.note || '', at: iso(s.daysAgo),
  }))
}

export function buildSeed() {
  const users = [
    // ----- Faculty -----
    { id: 'usr_vistal', email: 'jogie.vistal@msumarawi.edu.ph', password: DEMO_PASSWORD, name: 'Jogie A. Vistal', role: 'faculty',
      deptId: 'dep_is', employeeId: '15242', position: 'Assistant Professor IV', active: true, createdAt: iso(120) },
    { id: 'usr_cherry', email: 'cherrymaelandia720@gmail.com', password: DEMO_PASSWORD, name: 'Cherry Mae T. Landia', role: 'faculty',
      deptId: 'dep_is', employeeId: '20114', position: 'Instructor III', active: true, createdAt: iso(60) },
    { id: 'usr_fac3', email: 'amina.dimaporo@msumarawi.edu.ph', password: DEMO_PASSWORD, name: 'Amina H. Dimaporo', role: 'faculty',
      deptId: 'dep_math', employeeId: '18233', position: 'Associate Professor II', active: true, createdAt: iso(90) },
    // ----- Department Chairperson -----
    { id: 'usr_chair', email: 'chair.is@msumarawi.edu.ph', password: DEMO_PASSWORD, name: 'IS Department Chairperson', role: 'chair',
      deptId: 'dep_is', position: 'Chairperson, Department of Information Sciences', active: true, createdAt: iso(200) },
    // ----- College Dean -----
    { id: 'usr_dept', email: 'dean.cics@msumarawi.edu.ph', password: DEMO_PASSWORD, name: 'Prof. Almayrah A. Tiburon', role: 'dean',
      deptId: 'dep_is', position: 'Dean, College of Information and Computing Sciences', active: true, createdAt: iso(200) },
    // ----- OVCAA -----
    { id: 'usr_ovcaa', email: 'ovcaa.staff@msumarawi.edu.ph', password: DEMO_PASSWORD, name: 'Dr. Nida A. Ilupa', role: 'ovcaa',
      position: 'Special Assistant, OVCAA', active: true, createdAt: iso(200) },
    // ----- CAPP -----
    { id: 'usr_capp', email: 'capp.chair@msumarawi.edu.ph', password: DEMO_PASSWORD, name: 'Dr. Amerkhan G. Cabaro', role: 'capp',
      position: 'Vice Chancellor, OVCAA — Chairman, CAPP', active: true, createdAt: iso(200) },
    // ----- APC / USAPP -----
    { id: 'usr_apc', email: 'apc.usapp@msumarawi.edu.ph', password: DEMO_PASSWORD, name: 'Dr. Samsia P. Dumrang', role: 'apc',
      position: 'AVCAA — APC / USAPP', active: true, createdAt: iso(200) },
    // ----- BOR -----
    { id: 'usr_bor', email: 'bor.secretary@msumarawi.edu.ph', password: DEMO_PASSWORD, name: 'Atty. Norsary S. Mamad', role: 'bor',
      position: 'Secretary, Board of Regents', active: true, createdAt: iso(200) },
    // ----- Admin -----
    { id: 'usr_admin', email: 'admin@msumarawi.edu.ph', password: DEMO_PASSWORD, name: 'System Administrator', role: 'admin',
      position: 'ICT / Records Administrator', active: true, createdAt: iso(220) },
  ]

  // entries: { name, key, item, verified?, verifiedBy?, notes? }. `key` + `item`
  // (a criteria line item from the same application) link the document to the
  // "Link to accomplishment" selector's item so it shows up as a "View
  // Document" link beside that criterion, matching a real faculty upload.
  const docs = (entries) => entries.map((e) => {
    const c = CRITERIA.find((x) => x.key === e.key)
    const doc = {
      id: cid(), name: e.name, type: 'application/pdf', size: 180000 + Math.floor(Math.random() * 900000),
      uploadedAt: iso(30), dataUrl: null,
      itemId: e.item ? e.item.id : null,
      itemLabel: e.item && c ? `${c.code}. ${c.name} — ${e.item.description}` : null,
    }
    if (e.verified !== undefined) {
      doc.isVerified = e.verified
      doc.verificationNotes = e.notes || ''
      doc.verifiedBy = e.verifiedBy || null
      doc.verifiedAt = iso(e.verifiedDaysAgo ?? 25)
    }
    return doc
  })

  const dimCriteria = {
    edu: [ item('1B1-a', 'Doctorate degree — PhD Mathematics, MSU-IIT', 65, { date: '2018-05-20' }) ],
    work: [ item('2A1', 'Teaching service — MSU-Marawi (per year)', 12.4), item('2F', 'Unbroken service (per 5 years)', 10) ],
    prod: [ item('3A2-a', 'Journal articles — Scopus-indexed (2)', 18), item('3A1', 'Book chapter', 8) ],
    ter: [ item('4A', 'TER (validated semesters)', 6.2) ],
    growth: [ item('5C', 'Training programs', 3), item('5H2', 'Seminars / conferences', 9) ],
    inst: [ item('6A1-a', 'Standing committee — Chair', 4), item('6A3-b', 'Program Adviser', 11) ],
    ext: [ item('7A2N', 'Extension — National training', 3) ],
  }

  const cherryCriteria = {
    edu: [ item('1B1-b', "Master's degree — MSIT", 45), item('1B1-e', "Bachelor's degree — BSIT", 25) ],
    work: [ item('2A1', 'Teaching service — MSU-Marawi', 4.1) ],
    prod: [ item('3B2', 'Capstone research — ISRP System', 5) ],
    ter: [ item('4A', 'TER (recent semesters)', 2.8) ],
    growth: [ item('5H2', 'Seminars / webinars attended', 4) ],
    inst: [ item('6A5-c', 'Thesis panel member', 1.5) ],
    ext: [],
  }

  const applications = [
    // 1) Vistal — fully evaluated & APPROVED (drives reports + sample evaluation)
    {
      id: 'app_vistal', facultyId: 'usr_vistal', facultyName: 'Jogie A. Vistal', employeeId: '15242',
      deptId: 'dep_is', college: 'Information and Computing Sciences',
      currentRank: 'Assistant Professor IV', rankCategory: 'Associate Professor',
      academicYear: 'AY 2022–2023', previousPoints: 0,
      stage: 'approved', status: 'approved',
      createdAt: iso(95), submittedAt: iso(90),
      criteria: vistalCriteria,
      documents: docs([
        { name: 'TOR-and-Diploma-MSIT.pdf', key: 'edu', item: vistalCriteria.edu[0], verified: true, verifiedBy: 'IS Department Chairperson', verifiedDaysAgo: 88 },
        { name: 'Service-Record.pdf', key: 'work', item: vistalCriteria.work[3], verified: true, verifiedBy: 'Dr. Nida A. Ilupa', verifiedDaysAgo: 70 },
        { name: 'Journal-IJMRAS-Vol05.pdf', key: 'prod', item: vistalCriteria.prod[0], verified: true, verifiedBy: 'Dr. Nida A. Ilupa', verifiedDaysAgo: 70 },
        { name: 'TER-Summary.pdf', key: 'ter', item: vistalCriteria.ter[0], verified: true, verifiedBy: 'Dr. Nida A. Ilupa', verifiedDaysAgo: 70 },
        { name: 'Training-Certificates.pdf', key: 'growth', item: vistalCriteria.growth[0], verified: true, verifiedBy: 'Dr. Nida A. Ilupa', verifiedDaysAgo: 70 },
        { name: 'Committee-SOs.pdf', key: 'inst', item: vistalCriteria.inst[2], verified: true, verifiedBy: 'Dr. Nida A. Ilupa', verifiedDaysAgo: 70 },
        { name: 'Extension-MOA.pdf', key: 'ext', item: vistalCriteria.ext[0], verified: true, verifiedBy: 'Dr. Nida A. Ilupa', verifiedDaysAgo: 70 },
      ]),
      evaluatorComments: [
        { id: cid(), by: 'Dr. Amerkhan G. Cabaro', role: 'capp', text: 'All seven criteria validated against submitted documents. Scores confirmed.', at: iso(40) },
      ],
      borResolution: { number: 'BOR Res. No. 142, s. 2023', file: 'BOR-Resolution-142-2023.pdf', date: iso(20) },
      history: makeHistory([
        { stage: 'draft', action: 'created', actor: 'Jogie A. Vistal', role: 'faculty', daysAgo: 95, note: 'Application created' },
        { stage: 'dept_review', action: 'submit', actor: 'Jogie A. Vistal', role: 'faculty', daysAgo: 90, note: 'Submitted to Department/College' },
        { stage: 'ovcaa_review', action: 'endorse', actor: 'Prof. Almayrah A. Tiburon', role: 'dept', daysAgo: 80, note: 'Endorsed — portfolio complete' },
        { stage: 'capp_evaluation', action: 'qualify', actor: 'Dr. Nida A. Ilupa', role: 'ovcaa', daysAgo: 70, note: 'Marked Qualified; included in List of Qualified Applicants' },
        { stage: 'apc_review', action: 'score', actor: 'Dr. Amerkhan G. Cabaro', role: 'capp', daysAgo: 40, note: 'Scores finalized — 131.99 grand total' },
        { stage: 'bor_approval', action: 'rank', actor: 'Dr. Samsia P. Dumrang', role: 'apc', daysAgo: 30, note: 'Ranked and forwarded to BOR' },
        { stage: 'approved', action: 'approve', actor: 'Atty. Norsary S. Mamad', role: 'bor', daysAgo: 20, note: 'Approved — BOR Res. No. 142, s. 2023' },
      ]),
    },
    // 2) Dimaporo — at CAPP scoring (pending evaluator work)
    {
      id: 'app_dim', facultyId: 'usr_fac3', facultyName: 'Amina H. Dimaporo', employeeId: '18233',
      deptId: 'dep_math', college: 'Natural Sciences and Mathematics',
      currentRank: 'Associate Professor II', rankCategory: 'Full Professor',
      academicYear: 'AY 2025–2026', previousPoints: 110,
      stage: 'capp_evaluation', status: 'under_review',
      createdAt: iso(40), submittedAt: iso(35),
      criteria: dimCriteria,
      documents: docs([
        { name: 'PhD-Diploma.pdf', key: 'edu', item: dimCriteria.edu[0], verified: true, verifiedBy: 'Dr. Nida A. Ilupa', verifiedDaysAgo: 12 },
        { name: 'Service-Record-Dimaporo.pdf', key: 'work', item: dimCriteria.work[1], verified: true, verifiedBy: 'Dr. Nida A. Ilupa', verifiedDaysAgo: 12 },
        { name: 'Scopus-Articles.pdf', key: 'prod', item: dimCriteria.prod[0], verified: true, verifiedBy: 'Dr. Nida A. Ilupa', verifiedDaysAgo: 12 },
        { name: 'TER-Math.pdf', key: 'ter', item: dimCriteria.ter[0], verified: true, verifiedBy: 'Dr. Nida A. Ilupa', verifiedDaysAgo: 12 },
        { name: 'Seminar-Certs.pdf', key: 'growth', item: dimCriteria.growth[1], verified: false, verifiedBy: 'Dr. Nida A. Ilupa', verifiedDaysAgo: 12, notes: 'Scan is missing the back page with the CPD unit tally — please re-upload before CAPP scoring.' },
      ]),
      evaluatorComments: [],
      borResolution: null,
      history: makeHistory([
        { stage: 'draft', action: 'created', actor: 'Amina H. Dimaporo', role: 'faculty', daysAgo: 40, note: 'Application created' },
        { stage: 'dept_review', action: 'submit', actor: 'Amina H. Dimaporo', role: 'faculty', daysAgo: 35, note: 'Submitted to Department/College' },
        { stage: 'ovcaa_review', action: 'endorse', actor: 'College of NSM Dean', role: 'dept', daysAgo: 22, note: 'Endorsed to OVCAA' },
        { stage: 'capp_evaluation', action: 'qualify', actor: 'Dr. Nida A. Ilupa', role: 'ovcaa', daysAgo: 12, note: 'Marked Qualified → for CAPP scoring' },
      ]),
    },
    // 3) Landia (the demo user) — submitted, awaiting Department endorsement
    {
      id: 'app_cherry', facultyId: 'usr_cherry', facultyName: 'Cherry Mae T. Landia', employeeId: '20114',
      deptId: 'dep_is', college: 'Information and Computing Sciences',
      currentRank: 'Instructor III', rankCategory: 'Associate Professor',
      academicYear: 'AY 2025–2026', previousPoints: 0,
      stage: 'dept_review', status: 'submitted',
      createdAt: iso(8), submittedAt: iso(5),
      criteria: cherryCriteria,
      documents: docs([
        { name: 'Landia-TOR.pdf', key: 'edu', item: cherryCriteria.edu[0] },
        { name: 'Landia-Service-Record.pdf', key: 'work', item: cherryCriteria.work[0] },
        { name: 'Capstone-Certificate.pdf', key: 'prod', item: cherryCriteria.prod[0] },
      ]),
      evaluatorComments: [],
      borResolution: null,
      history: makeHistory([
        { stage: 'draft', action: 'created', actor: 'Cherry Mae T. Landia', role: 'faculty', daysAgo: 8, note: 'Application created' },
        { stage: 'dept_review', action: 'submit', actor: 'Cherry Mae T. Landia', role: 'faculty', daysAgo: 5, note: 'Submitted to Department/College' },
      ]),
    },
  ]

  const notifications = [
    { id: cid(), userId: 'usr_dept', title: 'New application to endorse', message: 'Cherry Mae T. Landia submitted an application for Associate Professor.', applicationId: 'app_cherry', read: false, createdAt: iso(5) },
    { id: cid(), userId: 'usr_capp', title: 'Application ready for scoring', message: 'Amina H. Dimaporo (Full Professor) was marked Qualified by OVCAA.', applicationId: 'app_dim', read: false, createdAt: iso(12) },
    { id: cid(), userId: 'usr_vistal', title: 'Promotion approved', message: 'Your promotion to Associate Professor IV was approved (BOR Res. No. 142, s. 2023).', applicationId: 'app_vistal', read: false, createdAt: iso(20) },
    { id: cid(), userId: 'usr_cherry', title: 'Application submitted', message: 'Your application is now awaiting Department/College endorsement.', applicationId: 'app_cherry', read: false, createdAt: iso(5) },
  ]

  const audit = [
    { id: cid(), userId: 'usr_bor', userName: 'Atty. Norsary S. Mamad', action: 'APPROVE', description: 'Recorded BOR approval for Jogie A. Vistal (Res. No. 142, s. 2023)', entityId: 'app_vistal', createdAt: iso(20) },
    { id: cid(), userId: 'usr_apc', userName: 'Dr. Samsia P. Dumrang', action: 'RANK', description: 'Forwarded Jogie A. Vistal to BOR', entityId: 'app_vistal', createdAt: iso(30) },
    { id: cid(), userId: 'usr_capp', userName: 'Dr. Amerkhan G. Cabaro', action: 'SCORE', description: 'Finalized ISRP scores for Jogie A. Vistal', entityId: 'app_vistal', createdAt: iso(40) },
    { id: cid(), userId: 'usr_ovcaa', userName: 'Dr. Nida A. Ilupa', action: 'QUALIFY', description: 'Marked Amina H. Dimaporo as Qualified', entityId: 'app_dim', createdAt: iso(12) },
    { id: cid(), userId: 'usr_cherry', userName: 'Cherry Mae T. Landia', action: 'SUBMIT', description: 'Submitted promotion application', entityId: 'app_cherry', createdAt: iso(5) },
  ]

  return { users, departments: DEPTS, applications, notifications, audit, meta: { seededAt: now.toISOString(), version: 2 } }
}
