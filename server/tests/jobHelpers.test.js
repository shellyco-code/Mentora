import test from 'node:test'
import assert from 'node:assert/strict'
import { computeJobMatchScore, formatSalaryRange, mapAdzunaJob } from '../utils/jobHelpers.js'

test('computeJobMatchScore is deterministic and finds matching skills with word boundaries', () => {
  const userSkills = ['React', 'Node.js', 'Go', 'Docker']
  const title = 'Senior React & Node.js Developer'
  const desc = 'Good team player building microservices with Docker.'

  const first = computeJobMatchScore(userSkills, title, desc)
  const second = computeJobMatchScore(userSkills, title, desc)

  assert.deepEqual(first, second)
  assert.deepEqual(first.matchedSkills, ['React', 'Node.js', 'Docker'])
  assert.equal(first.matchScore, 85)
})

test('computeJobMatchScore returns baseline 50 when user has no skills', () => {
  const res = computeJobMatchScore([], 'Backend Engineer', 'Build APIs')
  assert.equal(res.matchScore, 50)
  assert.deepEqual(res.matchedSkills, [])
})

test('formatSalaryRange handles missing or invalid values safely', () => {
  assert.equal(formatSalaryRange(500000, 1200000), '₹5,00,000 - ₹12,00,000')
  assert.equal(formatSalaryRange(500000, undefined), 'Not disclosed')
  assert.equal(formatSalaryRange(undefined, undefined), 'Not disclosed')
})

test('mapAdzunaJob safely maps incomplete Adzuna records without throwing', () => {
  const mapped = mapAdzunaJob({ title: '<b>Frontend</b> Dev' }, ['React'])
  assert.equal(mapped.title, 'Frontend Dev')
  assert.equal(mapped.company, 'Unknown company')
  assert.equal(mapped.location, 'Location not specified')
  assert.equal(mapped.salary, 'Not disclosed')
})
