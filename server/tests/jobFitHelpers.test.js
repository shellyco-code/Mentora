import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeSkillName,
  extractJobKeywords,
  computeDeterministicJobFit,
  sanitizeJobFitInput
} from '../utils/jobFitHelpers.js'

test('normalizeSkillName maps common aliases to canonical skill names', () => {
  assert.equal(normalizeSkillName('node'), 'Node.js')
  assert.equal(normalizeSkillName('nodejs'), 'Node.js')
  assert.equal(normalizeSkillName('js'), 'JavaScript')
  assert.equal(normalizeSkillName('postgres'), 'PostgreSQL')
  assert.equal(normalizeSkillName('k8s'), 'Kubernetes')
})

test('extractJobKeywords identifies canonical skills and respects word boundaries', () => {
  const jd = `
    We are hiring a Full Stack Engineer proficient in JS, React.js, and Node.
    You will build REST APIs backed by Postgres and Docker containers.
    Strong SQL and automated testing experience required. React is used daily.
  `
  const extracted = extractJobKeywords(jd)
  const names = extracted.map(item => item.name)

  assert.ok(names.includes('JavaScript'))
  assert.ok(names.includes('React'))
  assert.ok(names.includes('Node.js'))
  assert.ok(names.includes('PostgreSQL'))
  assert.ok(names.includes('Docker'))
  assert.ok(names.includes('SQL'))
  assert.ok(names.includes('Automated Testing'))
  // Java should not match JavaScript
  assert.equal(names.includes('Java'), false)
  // React appeared twice so weight is 2
  assert.equal(extracted.find(i => i.name === 'React')?.weight, 2)
})

test('computeDeterministicJobFit computes bounded 0-100 score and ranks missing keywords by frequency', () => {
  const jd = `
    Requirements: Docker is essential for our platform. Docker deployments, Kubernetes cluster management,
    and Docker networking are core responsibilities. Kubernetes, Terraform, React, JavaScript.
  `
  const result = computeDeterministicJobFit(jd, ['React', 'js'], 'Built web apps with Node and PostgreSQL.')

  assert.ok(result.matchScore >= 0 && result.matchScore <= 100)
  assert.ok(result.matchedKeywords.includes('React'))
  assert.ok(result.matchedKeywords.includes('JavaScript'))
  // Missing keywords should rank Docker (3 mentions) >= Kubernetes (2) >= Terraform (1)
  assert.equal(result.missingKeywords[0], 'Docker')
  assert.equal(result.missingKeywords[1], 'Kubernetes')
  assert.equal(result.missingKeywords[2], 'Terraform')
  assert.equal(result.scoreBreakdown.matchScore, result.matchScore)
})

test('computeDeterministicJobFit returns 0 when job description is empty or has no recognized keywords', () => {
  assert.equal(computeDeterministicJobFit('', ['React']).matchScore, 0)
  const noKeywords = computeDeterministicJobFit('Seeking a friendly person to greet guests at our downtown front desk every morning.', ['React'])
  assert.equal(noKeywords.matchScore, 0)
  assert.deepEqual(noKeywords.matchedKeywords, [])
  assert.deepEqual(noKeywords.missingKeywords, [])
})

test('sanitizeJobFitInput enforces length bounds and strips control characters', () => {
  assert.ok(sanitizeJobFitInput({ jobDescription: '' }).error)
  assert.ok(sanitizeJobFitInput({ jobDescription: 'Too short' }).error)
  assert.ok(sanitizeJobFitInput({ jobDescription: 'a'.repeat(8001) }).error)

  const clean = sanitizeJobFitInput({
    jobDescription: `Hello\u0000 world ${'a'.repeat(200)}`,
    jobTitle: '  Frontend\u0007 Engineer  ',
    company: '  Acme\u0002 Corp '
  })
  assert.equal(clean.error, undefined)
  assert.equal(clean.jobDescription.includes('\u0000'), false)
  assert.equal(clean.jobTitle, 'Frontend Engineer')
  assert.equal(clean.company, 'Acme Corp')
})
