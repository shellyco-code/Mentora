import test from 'node:test'
import assert from 'node:assert/strict'
import { sanitizeProfilePayload, ProfileValidationError } from '../utils/profileValidator.js'

test('sanitizeProfilePayload strips protected and unknown fields (blocks mass assignment)', () => {
  const result = sanitizeProfilePayload({
    fullName: '  Ada Lovelace  ',
    targetCareer: 'Systems Engineer',
    skillsList: ['C++', 'Rust'],
    userId: 'attacker-uid',
    createdAt: '1999-01-01T00:00:00Z',
    lastQuizScore: 100,
    resumeAnalysis: { summary: 'hacked' },
    resumeUrl: 'https://evil.example/a.pdf',
    analyzedAt: '2026-01-01T00:00:00Z'
  })

  assert.equal(result.fullName, 'Ada Lovelace')
  assert.equal(result.targetCareer, 'Systems Engineer')
  assert.deepEqual(result.skillsList, ['C++', 'Rust'])
  assert.equal('userId' in result, false)
  assert.equal('createdAt' in result, false)
  assert.equal('lastQuizScore' in result, false)
  assert.equal('resumeAnalysis' in result, false)
  assert.equal('resumeUrl' in result, false)
  assert.equal('analyzedAt' in result, false)
})

test('sanitizeProfilePayload rejects invalid types, oversized arrays and bad URLs with ProfileValidationError', () => {
  assert.throws(
    () => sanitizeProfilePayload({ fullName: 12345 }),
    ProfileValidationError
  )
  assert.throws(
    () => sanitizeProfilePayload({ skillsList: Array.from({ length: 51 }, (_, i) => `Skill ${i}`) }),
    ProfileValidationError
  )
  assert.throws(
    () => sanitizeProfilePayload({ social: { github: 'javascript:alert(1)' } }),
    ProfileValidationError
  )
  assert.throws(
    () => sanitizeProfilePayload({ userId: 'only-protected-field' }),
    ProfileValidationError
  )
})
