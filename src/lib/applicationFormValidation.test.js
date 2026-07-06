import { describe, it, expect } from 'vitest'
import { validateForSubmit, friendlyUploadError } from './applicationFormValidation.js'

const blankCriteria = () => ({ edu: [], work: [], prod: [], ter: [], growth: [], inst: [], ext: [] })
const item = (overrides = {}) => ({ id: 'i1', description: 'Something', points: 5, ...overrides })

describe('validateForSubmit', () => {
  it('requires Current Rank and Academic Year', () => {
    const form = { currentRank: '', academicYear: '', criteria: blankCriteria(), documents: [] }
    const { errors } = validateForSubmit(form)
    expect(errors).toContain('Current Rank is required.')
    expect(errors).toContain('Academic Year is required.')
  })

  it('rejects an Academic Year with no plausible year in it', () => {
    const form = { currentRank: 'X', academicYear: 'sometime soon', criteria: blankCriteria(), documents: [] }
    const { errors } = validateForSubmit(form)
    expect(errors.some((e) => e.includes('should include a year'))).toBe(true)
  })

  it('accepts a well-formed Academic Year', () => {
    const form = { currentRank: 'X', academicYear: 'AY 2025–2026', criteria: { ...blankCriteria(), edu: [item()] }, documents: [{ id: 'd1', itemId: 'i1' }] }
    const { errors } = validateForSubmit(form)
    expect(errors.some((e) => e.includes('Academic Year'))).toBe(false)
  })

  it('requires at least one criteria item', () => {
    const form = { currentRank: 'X', academicYear: '2026', criteria: blankCriteria(), documents: [] }
    const { errors } = validateForSubmit(form)
    expect(errors.some((e) => e.includes('at least one accomplishment'))).toBe(true)
  })

  it('flags an item missing a description or with non-positive points', () => {
    const form = {
      currentRank: 'X', academicYear: '2026', documents: [{ id: 'd1', itemId: 'i1' }, { id: 'd2', itemId: 'i2' }],
      criteria: { ...blankCriteria(), edu: [item({ id: 'i1', description: '' }), item({ id: 'i2', points: 0 })] },
    }
    const { itemIssues } = validateForSubmit(form)
    expect(itemIssues.i1).toBe('Description is required.')
    expect(itemIssues.i2).toBe('Points must be greater than 0.')
  })

  it('requires at least one document', () => {
    const form = { currentRank: 'X', academicYear: '2026', criteria: { ...blankCriteria(), edu: [item({ points: 0 })] }, documents: [] }
    const { errors } = validateForSubmit(form)
    expect(errors.some((e) => e.includes('at least one supporting document'))).toBe(true)
  })

  it('blocks submission while any document is still flagged invalid/missing', () => {
    const form = {
      currentRank: 'X', academicYear: '2026',
      criteria: { ...blankCriteria(), edu: [item()] },
      documents: [{ id: 'd1', itemId: 'i1', isVerified: false }],
    }
    const { errors } = validateForSubmit(form)
    expect(errors.some((e) => e.includes('flagged as missing/invalid'))).toBe(true)
  })

  it('flags a positive-points item with no linked document', () => {
    const form = {
      currentRank: 'X', academicYear: '2026',
      criteria: { ...blankCriteria(), edu: [item({ id: 'i1', points: 10 })] },
      documents: [{ id: 'd1', itemId: 'someone-else' }],
    }
    const { errors } = validateForSubmit(form)
    expect(errors.some((e) => e.includes('no supporting document linked'))).toBe(true)
  })

  it('passes cleanly for a complete, well-supported application', () => {
    const form = {
      currentRank: 'Assistant Professor IV', academicYear: 'AY 2025-2026',
      criteria: { ...blankCriteria(), edu: [item({ id: 'i1', points: 10 })] },
      documents: [{ id: 'd1', itemId: 'i1', isVerified: true }],
    }
    const { errors, itemIssues } = validateForSubmit(form)
    expect(errors).toEqual([])
    expect(itemIssues).toEqual({})
  })
})

describe('friendlyUploadError', () => {
  it('maps permission/RLS errors to a plain-language message', () => {
    expect(friendlyUploadError('new row violates row-level security policy')).toMatch(/permission/i)
  })
  it('maps a missing bucket to a setup message', () => {
    expect(friendlyUploadError('Bucket not found')).toMatch(/storage is not set up/i)
  })
  it('falls back to a generic prefixed message for anything else', () => {
    expect(friendlyUploadError('network timeout')).toBe('Upload failed: network timeout')
  })
})
