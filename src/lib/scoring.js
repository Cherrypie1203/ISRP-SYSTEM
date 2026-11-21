// =============================================================
//  ISRP SCORING ENGINE
//  Computes weighted points, base points, grand total and the
//  resulting academic rank from validated criterion scores.
//  Follows the official ISRP 2005 computation (Summary-2 sheet):
//  per criterion, (previous + current) x weight, then + base.
// =============================================================
import { CRITERIA, WEIGHTS, BASE_POINTS, RANK_SCHEME } from '../data/isrpConfig.js'

const round = (n, d = 4) => {
  const f = Math.pow(10, d)
  return Math.round((n + Number.EPSILON) * f) / f
}

// Sum the validated points of every line item under a criterion.
// An item counts only when the evaluator has validated it (validated !== false
// once a score is given). For computation we use `points` when validated.
export function criterionRawPoints(items = []) {
  return round(
    items.reduce((sum, it) => {
      const p = Number(it.points) || 0
      return it.validated === false ? sum : sum + p
    }, 0),
    4
  )
}

// Full evaluation computation.
//  application: {
//    rankCategory,
//    previousByCriterion?: { edu: n, work: n, ... }  // per-criterion carry-over (official)
//    previousPoints?: n,                             // legacy scalar (added after weighting)
//    criteria: { edu: [items], ... },
//  }
export function computeEvaluation(application) {
  const rankCategory = application.rankCategory
  const weights = WEIGHTS[rankCategory] || {}
  const base = BASE_POINTS[rankCategory] ?? 0
  const prevBy = application.previousByCriterion || null
  // Legacy scalar fallback for records saved before per-criterion carry-over
  const legacyPrev = prevBy ? 0 : Number(application.previousPoints) || 0

  const rows = CRITERIA.map((c) => {
    const items = (application.criteria && application.criteria[c.key]) || []
    const current = criterionRawPoints(items)
    const previous = prevBy ? round(Number(prevBy[c.key]) || 0, 4) : 0
    const total = round(current + previous, 4)
    const weight = weights[c.key] ?? 0
    const weighted = round(total * weight, 4)
    return {
      key: c.key,
      code: c.code,
      name: c.name,
      itemCount: items.length,
      validatedCount: items.filter((i) => i.validated !== false && i.points != null && i.points !== '').length,
      previous,
      current,
      total,
      weight,
      weighted,
    }
  })

  const rawTotal = round(rows.reduce((s, r) => s + r.current, 0), 4)
  const previousTotal = round(rows.reduce((s, r) => s + r.previous, 0), 4)
  const weightedTotal = round(rows.reduce((s, r) => s + r.weighted, 0), 4)
  const grandTotal = round(weightedTotal + base + legacyPrev, 4)
  const resultingRank = rankFromPoints(grandTotal)
  const targetRankPoints = minPointsForCategory(rankCategory)
  // Implementing guideline no. 8: one point or less short still gets the rank
  const qualifies = grandTotal >= targetRankPoints - 1
  const roundedUp = qualifies && grandTotal < targetRankPoints

  return {
    rankCategory,
    rows,
    rawTotal,
    previousTotal,
    weightedTotal,
    basePoints: base,
    previousPoints: legacyPrev, // legacy scalar only; per-criterion prev is inside rows
    grandTotal,
    resultingRank,
    qualifies,
    roundedUp,
    targetRankPoints,
  }
}

// Convert a grand-total score to the highest rank it satisfies.
// Guideline no. 8: a shortfall of one point or less rounds up to the next rank.
export function rankFromPoints(points) {
  let rank = null
  for (const tier of RANK_SCHEME) {
    if (points >= tier.points - 1) rank = tier.rank
  }
  return rank || 'Below Instructor I'
}

// Minimum grand total to reach the *first* level of a rank category.
export function minPointsForCategory(category) {
  const first = RANK_SCHEME.find((t) => t.rank.startsWith(category))
  return first ? first.points : 0
}

// The next rank a faculty member can reach from a given grand-total, and how
// many points are still needed for it. Drives the dashboard's motivational
// "X points to <next rank>" milestone. `floorPoints` is the threshold of the
// rank already attained, so a progress bar can fill within the current→next
// band instead of from zero. Uses the same guideline-8 one-point grace as
// rankFromPoints(): a tier is "reached" once points >= tier.points - 1, so
// the next milestone is the first tier not yet reached. Returns null when the
// grand-total is already at or above the top tier.
export function nextRankTarget(points) {
  const p = Number(points) || 0
  let floorPoints = 0
  for (const tier of RANK_SCHEME) {
    if (p < tier.points - 1) {
      return {
        nextRank: tier.rank,
        targetPoints: tier.points,
        pointsToNext: round(Math.max(0, tier.points - p), 2),
        floorPoints,
      }
    }
    floorPoints = tier.points
  }
  return null
}

// Official TER formula (ISRP 2005 / evaluation workbook):
//   points per semester = (rating - 75) x 0.20, rating valid from 50 to 100.
// 75 is the Satisfactory/Unsatisfactory boundary; max is 5 pts (rating 100).
export function terPointsFromRating(rating) {
  const r = Number(rating) || 0
  if (r < 50 || r > 100) return 0
  return round(Math.max(0, (r - 75) * 0.2), 4)
}

// Descriptive equivalent of a TER percentage (official bands)
export function terBand(rating) {
  const r = Number(rating) || 0
  if (r >= 93) return 'Outstanding'
  if (r >= 85) return 'Very Satisfactory'
  if (r >= 75) return 'Satisfactory'
  if (r >= 66) return 'Poor'
  return 'Failed'
}
