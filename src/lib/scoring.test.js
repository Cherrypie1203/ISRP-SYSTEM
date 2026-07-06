import { describe, it, expect } from 'vitest'
import { computeEvaluation, criterionRawPoints, rankFromPoints, minPointsForCategory, terPointsFromRating, terBand } from './scoring.js'

describe('criterionRawPoints', () => {
  it('sums points from validated items only', () => {
    const items = [{ points: 10, validated: true }, { points: 5, validated: false }, { points: 3 }]
    // validated:false is excluded; missing `validated` counts (only an explicit false excludes)
    expect(criterionRawPoints(items)).toBe(13)
  })
  it('treats a missing/blank points field as zero', () => {
    expect(criterionRawPoints([{ points: '' }, { points: undefined }])).toBe(0)
  })
  it('returns 0 for an empty or missing item list', () => {
    expect(criterionRawPoints([])).toBe(0)
    expect(criterionRawPoints()).toBe(0)
  })
})

describe('rankFromPoints', () => {
  it('resolves an exact tier boundary', () => {
    expect(rankFromPoints(130)).toBe('Associate Professor IV')
  })
  it('rounds up a shortfall of one point or less (guideline no. 8)', () => {
    expect(rankFromPoints(129)).toBe('Associate Professor IV')
  })
  it('does not round up a shortfall greater than one point', () => {
    expect(rankFromPoints(128)).toBe('Associate Professor III')
  })
  it('below the lowest tier has no rank', () => {
    expect(rankFromPoints(0)).toBe('Below Instructor I')
  })
  it('at or above the top tier resolves to University Professor', () => {
    expect(rankFromPoints(500)).toBe('University Professor')
    expect(rankFromPoints(9999)).toBe('University Professor')
  })
})

describe('minPointsForCategory', () => {
  it('finds the first (lowest) tier of a rank category', () => {
    expect(minPointsForCategory('Associate Professor')).toBe(100)
    expect(minPointsForCategory('Full Professor')).toBe(155)
  })
  it('returns 0 for an unrecognized category', () => {
    expect(minPointsForCategory('Not A Real Category')).toBe(0)
  })
})

describe('terPointsFromRating — official (rating - 75) x 0.20 formula', () => {
  it('computes points for a passing rating', () => {
    expect(terPointsFromRating(88)).toBeCloseTo(2.6, 4)
    expect(terPointsFromRating(100)).toBeCloseTo(5, 4)
  })
  it('floors at zero for a rating at or below the 75 boundary', () => {
    expect(terPointsFromRating(75)).toBe(0)
    expect(terPointsFromRating(60)).toBe(0)
  })
  it('rejects ratings outside the valid 50-100 range', () => {
    expect(terPointsFromRating(49)).toBe(0)
    expect(terPointsFromRating(101)).toBe(0)
  })
})

describe('terBand', () => {
  it('maps rating bands to their descriptive label', () => {
    expect(terBand(95)).toBe('Outstanding')
    expect(terBand(90)).toBe('Very Satisfactory')
    expect(terBand(80)).toBe('Satisfactory')
    expect(terBand(70)).toBe('Poor')
    expect(terBand(50)).toBe('Failed')
  })
})

describe('computeEvaluation — full grand-total pipeline', () => {
  // Reproduces the seeded "Vistal 2022" application, which the codebase
  // documents as reconciling to a grand total of 131.99 (Associate
  // Professor IV) — a real regression guard against the weight table or
  // rounding rules drifting.
  const vistalApp = {
    rankCategory: 'Associate Professor',
    previousPoints: 0,
    criteria: {
      edu: [
        { points: 45, validated: true }, { points: 25, validated: true }, { points: 5, validated: true },
      ],
      work: [
        { points: 2.6578, validated: true }, { points: 5.0005, validated: true },
        { points: 5.0005, validated: true }, { points: 5, validated: true },
      ],
      prod: [
        { points: 7.5, validated: true }, { points: 5, validated: true },
        { points: 5, validated: true }, { points: 7.5, validated: true },
      ],
      ter: [{ points: 2.60056, validated: true }, { points: 1.9509, validated: true }],
      growth: [{ points: 4.128, validated: true }, { points: 14, validated: true }, { points: 2, validated: true }],
      inst: [
        { points: 22.65, validated: true }, { points: 6, validated: true },
        { points: 6.75, validated: true }, { points: 2, validated: true }, { points: 7, validated: true },
      ],
      ext: [{ points: 1, validated: true }],
    },
  }

  it('reproduces the official grand total and resulting rank', () => {
    const ev = computeEvaluation(vistalApp)
    expect(ev.grandTotal).toBeCloseTo(131.99, 1)
    expect(ev.resultingRank).toBe('Associate Professor IV')
    expect(ev.qualifies).toBe(true)
  })

  it('excludes a disqualified (validated: false) item from the total', () => {
    const withDisqualified = {
      ...vistalApp,
      criteria: { ...vistalApp.criteria, ext: [{ points: 1, validated: false }] },
    }
    const base = computeEvaluation(vistalApp).grandTotal
    const disqualified = computeEvaluation(withDisqualified).grandTotal
    expect(disqualified).toBeLessThan(base)
  })

  it('adds per-criterion previous points before weighting, not after', () => {
    const withPrev = { ...vistalApp, previousByCriterion: { edu: 10, work: 0, prod: 0, ter: 0, growth: 0, inst: 0, ext: 0 } }
    const weightEdu = 0.3 // Associate Professor edu weight
    const delta = computeEvaluation(withPrev).grandTotal - computeEvaluation(vistalApp).grandTotal
    expect(delta).toBeCloseTo(10 * weightEdu, 4)
  })

  it('an application with zero claimed points still gets its base points but does not qualify', () => {
    const empty = { rankCategory: 'Associate Professor', criteria: { edu: [], work: [], prod: [], ter: [], growth: [], inst: [], ext: [] } }
    const ev = computeEvaluation(empty)
    // Base points (70 for Associate Professor) are granted unconditionally —
    // only the weighted criteria total is zero.
    expect(ev.weightedTotal).toBe(0)
    expect(ev.grandTotal).toBe(ev.basePoints)
    expect(ev.qualifies).toBe(false)
  })
})
