// =============================================================
//  OFFICIAL MSU ISRP CONFIGURATION
//  (Integrated Scheme for Ranking and Promotion)
//  Encoded from the official MSU-Marawi ISRP forms and the
//  Table of Weights / Rank Scheme (CIT-JOGIE VISTAL 2022).
// =============================================================

// The seven evaluation criteria
export const CRITERIA = [
  { key: 'edu',    code: 'I',   name: 'Educational Attainment' },
  { key: 'work',   code: 'II',  name: 'Work Experience' },
  { key: 'prod',   code: 'III', name: 'Productivity' },
  { key: 'ter',    code: 'IV',  name: 'Teaching Efficiency Rating' },
  { key: 'growth', code: 'V',   name: 'Professional Growth' },
  { key: 'inst',   code: 'VI',  name: 'Institutional Services / Extra-Academic Activities' },
  { key: 'ext',    code: 'VII', name: 'Extension Services' },
]

// Rank categories a faculty member may apply for
export const RANK_CATEGORIES = [
  'Associate Professor',
  'Full Professor',
  'Research Professor',
  'University Professor',
]

// Table of Weights — weight applied to each criterion's raw points,
// indexed by the rank category being applied for.
export const WEIGHTS = {
  'Associate Professor':  { edu: 0.3, work: 0.4, prod: 0.7, ter: 0.4, growth: 0.2, inst: 0.2, ext: 0.2 },
  'Full Professor':       { edu: 0.2, work: 0.3, prod: 0.8, ter: 0.4, growth: 0.1, inst: 0.3, ext: 0.3 },
  'Research Professor':   { edu: 0.1, work: 0.2, prod: 0.9, ter: 0.4, growth: 0.0, inst: 0.4, ext: 0.4 },
  'University Professor': { edu: 0.0, work: 0.1, prod: 1.0, ter: 0.4, growth: 0.0, inst: 0.6, ext: 0.6 },
}

// Base points added to the weighted total, by rank category applied for.
export const BASE_POINTS = {
  'Instructor': 0,
  'Assistant Professor': 0,
  'Associate Professor': 70,
  'Full Professor': 100,
  'Research Professor': 280,
  'University Professor': 420,
}

// Rank Scheme — grand total points map to a specific academic rank.
// (points = minimum grand total required for the rank)
export const RANK_SCHEME = [
  { points: 30,  rank: 'Instructor I' },
  { points: 40,  rank: 'Instructor II' },
  { points: 50,  rank: 'Instructor III' },
  { points: 60,  rank: 'Assistant Professor I' },
  { points: 70,  rank: 'Assistant Professor II' },
  { points: 80,  rank: 'Assistant Professor III' },
  { points: 90,  rank: 'Assistant Professor IV' },
  { points: 100, rank: 'Associate Professor I' },
  { points: 110, rank: 'Associate Professor II' },
  { points: 120, rank: 'Associate Professor III' },
  { points: 130, rank: 'Associate Professor IV' },
  { points: 140, rank: 'Associate Professor V' },
  { points: 155, rank: 'Full Professor I' },
  { points: 170, rank: 'Full Professor II' },
  { points: 185, rank: 'Full Professor III' },
  { points: 200, rank: 'Full Professor IV' },
  { points: 215, rank: 'Full Professor V' },
  { points: 230, rank: 'Full Professor VI' },
  { points: 350, rank: 'Research Professor' },
  { points: 500, rank: 'University Professor' },
]

// Reference point values used by evaluators (from the official forms)
export const EDU_DEGREE_POINTS = [
  { code: '1B1-a', label: 'Doctorate degree', points: 65 },
  { code: '1B1-b', label: "Master's degree", points: 45 },
  { code: '1B1-c', label: "Bachelor's degree + more than 5 yrs (M.D., LlB, DDM, DVM, etc.)", points: 45 },
  { code: '1B1-d', label: "Bachelor's degree of at least 5 years", points: 35 },
  { code: '1B1-e', label: "Bachelor's degree (4 years)", points: 30 },
]

export const HONOR_POINTS = [
  { label: 'Summa Cum Laude', points: 10 },
  { label: 'Magna Cum Laude', points: 8 },
  { label: 'Cum Laude', points: 5 },
  { label: 'Not Applicable', points: 0 },
]

// Suggested sub-item templates per criterion to guide faculty data entry
// and evaluator scoring. Faculty add line items; evaluators validate points.
export const CRITERION_GUIDE = {
  edu: {
    blurb: 'Degrees earned, scholastic honors and additional studies within the field of specialization.',
    items: [
      'Doctorate degree (65)', "Master's degree (45)", "Bachelor's degree (25–35)",
      'Scholastic honors / GPA (Summa 10, Magna 8, Cum Laude 5)', 'Additional degree within specialization',
    ],
  },
  work: {
    blurb: 'Teaching and relevant professional service. Teaching service in one’s field at MSU = 0.0137 pt/day; unbroken MSU service = 5 pts per 5 years.',
    items: ['Teaching service per year (field of specialization)', 'Unbroken service at MSU (per 5 years = 5 pts)', 'Relevant non-teaching / industry experience'],
  },
  prod: {
    blurb: 'Published & unpublished output: books, journal articles, researches, inventions, creative works, papers read.',
    items: ['Book / Monograph', 'Journal article (international/national)', 'Unpublished research', 'Invention / design / new technology', 'Paper read / poster presented'],
  },
  ter: {
    blurb: 'Teaching Efficiency Rating per semester. Official formula: (rating − 75) × 0.20, rating valid 50–100 (max 5 pts/semester). Only semesters not credited in a previous evaluation count.',
    items: ['TER per semester (rating % → points)'],
  },
  growth: {
    blurb: 'Licensure/board exams, training programs (max 1/yr), editorial roles, consultancy, awards, seminars (max 3/yr).',
    items: ['Licensure / Board / Bar examination', 'Training program by duration (Intl 7–10 / Natl 4–6 / Reg-Local 1–3; max 1/yr)', 'Seminar / workshop / conference (Intl 2, Natl 1, Local 0.5; max 3/yr)', 'Professional award / honor', 'Editorial board / consultancy'],
  },
  inst: {
    blurb: 'Membership/officialship in committees, manpower training, thesis advising, program adviser, information programs.',
    items: ['Standing committee (Chair 2 / Member 1)', 'Ad-hoc committee (Chair 1 / Vice 0.75 / Member 0.5)', 'Thesis adviser (1) / panel (0.5)', 'Program adviser', 'Resource person / lecturer (0.5)'],
  },
  ext: {
    blurb: 'Extension & community service: manpower training, information programs, sports, arts & cultural activities for external communities.',
    items: ['Manpower training / community program (Intl/Natl/Regional/Local)', 'Information / communication program', 'Sports / arts / cultural activity'],
  },
}
