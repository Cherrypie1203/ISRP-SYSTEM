import { describe, it, expect } from 'vitest'
import { validateEmail, validatePassword, validatePhoneNumber, validateFileSize, validateFileType } from './validators.js'

describe('validateEmail', () => {
  it('accepts well-formed addresses', () => {
    expect(validateEmail('faculty@msumarawi.edu.ph')).toBe(true)
    expect(validateEmail('a.b+c@sub.example.com')).toBe(true)
  })
  it('rejects malformed addresses', () => {
    expect(validateEmail('not-an-email')).toBe(false)
    expect(validateEmail('missing@domain')).toBe(false)
    expect(validateEmail('@missing-local.com')).toBe(false)
    expect(validateEmail('')).toBe(false)
  })
})

describe('validatePassword', () => {
  it('requires at least 8 characters', () => {
    expect(validatePassword('short')).toBe(false)
    expect(validatePassword('exactly8')).toBe(true)
    expect(validatePassword('demo1234')).toBe(true)
  })
})

describe('validatePhoneNumber', () => {
  it('accepts common PH/US-style formats', () => {
    expect(validatePhoneNumber('09171234567')).toBe(true)
    expect(validatePhoneNumber('+639171234567')).toBe(true)
    expect(validatePhoneNumber('123-456-7890')).toBe(true)
  })
  it('rejects obviously invalid numbers', () => {
    expect(validatePhoneNumber('abc')).toBe(false)
    expect(validatePhoneNumber('123')).toBe(false)
  })
})

const file = (size, type = 'application/pdf') => ({ size, type })

describe('validateFileSize', () => {
  it('accepts a file at or under the limit', () => {
    expect(validateFileSize(file(5 * 1024 * 1024), 10)).toBe(true)
    expect(validateFileSize(file(10 * 1024 * 1024), 10)).toBe(true)
  })
  it('rejects a file over the limit', () => {
    expect(validateFileSize(file(11 * 1024 * 1024), 10)).toBe(false)
  })
  it('defaults to a 10 MB limit when none is given', () => {
    expect(validateFileSize(file(9 * 1024 * 1024))).toBe(true)
    expect(validateFileSize(file(11 * 1024 * 1024))).toBe(false)
  })
})

describe('validateFileType', () => {
  const allowed = ['application/pdf', 'image/jpeg', 'image/png']
  it('accepts a type in the allow-list', () => {
    expect(validateFileType(file(1, 'application/pdf'), allowed)).toBe(true)
    expect(validateFileType(file(1, 'image/png'), allowed)).toBe(true)
  })
  it('rejects a type not in the allow-list', () => {
    expect(validateFileType(file(1, 'application/x-msdownload'), allowed)).toBe(false)
    expect(validateFileType(file(1, 'text/html'), allowed)).toBe(false)
  })
})
