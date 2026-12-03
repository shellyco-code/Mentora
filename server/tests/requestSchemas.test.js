import test from 'node:test'
import assert from 'node:assert/strict'
import {
  quizQuestionsQuerySchema,
  quizSubmitBodySchema,
  progressTaskUpdateBodySchema,
  roadmapTaskUpdateBodySchema,
  jobFitAnalyzeBodySchema,
  emptyBodySchema
} from '../utils/requestSchemas.js'

test('quizSubmitBodySchema accepts valid payload and rejects invalid answers', () => {
  const ok = quizSubmitBodySchema.safeParse({
    quizId: 'quiz_123',
    answers: { q1: 'Option A', q2: 'Option B' }
  })
  assert.equal(ok.success, true)

  const bad = quizSubmitBodySchema.safeParse({
    quizId: '',
    answers: ['Option A']
  })
  assert.equal(bad.success, false)
})

test('quizQuestionsQuerySchema enforces non-empty career string', () => {
  assert.equal(quizQuestionsQuerySchema.safeParse({ career: 'Full Stack Developer' }).success, true)
  assert.equal(quizQuestionsQuerySchema.safeParse({ career: '   ' }).success, false)
})

test('progressTaskUpdateBodySchema and roadmapTaskUpdateBodySchema validate types and bounds', () => {
  assert.equal(
    progressTaskUpdateBodySchema.safeParse({ taskId: 't1', completed: true }).success,
    true
  )
  assert.equal(
    progressTaskUpdateBodySchema.safeParse({ taskId: 't1', completed: 'yes' }).success,
    false
  )

  assert.equal(
    roadmapTaskUpdateBodySchema.safeParse({ phaseIndex: 0, taskIndex: 2, completed: false }).success,
    true
  )
  assert.equal(
    roadmapTaskUpdateBodySchema.safeParse({ phaseIndex: -1, taskIndex: 0, completed: true }).success,
    false
  )
  assert.equal(
    roadmapTaskUpdateBodySchema.safeParse({ phaseIndex: 1.5, taskIndex: 0, completed: true }).success,
    false
  )
})

test('jobFitAnalyzeBodySchema strips control chars and checks 200-8000 length limits', () => {
  const shortRes = jobFitAnalyzeBodySchema.safeParse({ jobDescription: 'Too short' })
  assert.equal(shortRes.success, false)

  const valid = jobFitAnalyzeBodySchema.safeParse({
    jobDescription: `  Valid\u0000 description ${'a'.repeat(200)} `,
    jobTitle: ' Backend Engineer '
  })
  assert.equal(valid.success, true)
  assert.equal(valid.data.jobDescription.includes('\u0000'), false)
  assert.equal(valid.data.jobTitle, 'Backend Engineer')
  assert.equal(valid.data.company, '')
})

test('emptyBodySchema accepts undefined or {} and rejects unexpected fields', () => {
  assert.equal(emptyBodySchema.safeParse(undefined).success, true)
  assert.equal(emptyBodySchema.safeParse({}).success, true)
  assert.equal(emptyBodySchema.safeParse({ extra: true }).success, false)
})
