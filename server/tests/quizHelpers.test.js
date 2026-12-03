import test from 'node:test'
import assert from 'node:assert/strict'
import { validateQuizQuestions, gradeQuiz, buildDeterministicQuizFeedback } from '../utils/quizHelpers.js'

test('validateQuizQuestions reassigns missing or duplicate ids and enforces 4 options', () => {
  const validated = validateQuizQuestions([
    {
      id: 'q1',
      question: 'What is HTTP 401?',
      options: ['Unauthorized', 'Not Found', 'Server Error', 'OK'],
      correctAnswer: 'Unauthorized',
      topic: 'HTTP'
    },
    {
      id: 'q1',
      question: 'Which hook manages state?',
      options: ['useState', 'useMemo', 'useRef', 'useId'],
      correctAnswer: 'useState',
      topic: 'React'
    }
  ])

  assert.deepEqual(validated.map(q => q.id), ['q1', 'q2'])
  assert.throws(() => validateQuizQuestions([{ question: 'Bad', options: ['A', 'B'], correctAnswer: 'A' }]))
  assert.throws(() => validateQuizQuestions([{ question: 'Bad', options: ['A', 'B', 'C', 'D'], correctAnswer: 'Z' }]))
})

test('gradeQuiz computes exact score from answers keyed by question id', () => {
  const questions = [
    { id: 'q1', question: 'Q1', options: ['A', 'B', 'C', 'D'], correctAnswer: 'A', topic: 'React' },
    { id: 'q2', question: 'Q2', options: ['A', 'B', 'C', 'D'], correctAnswer: 'C', topic: 'Node' },
    { id: 'q3', question: 'Q3', options: ['A', 'B', 'C', 'D'], correctAnswer: 'D', topic: 'Node' }
  ]
  const answers = { q1: 'A', q2: 'B', q3: 'D' }

  const graded = gradeQuiz(questions, answers)
  assert.equal(graded.correctCount, 2)
  assert.equal(graded.total, 3)
  assert.equal(graded.score, 67)
  assert.equal(graded.review[0].isCorrect, true)
  assert.equal(graded.review[1].isCorrect, false)
  assert.equal(graded.review[1].yourAnswer, 'B')
  assert.equal(graded.review[1].correctAnswer, 'C')
  assert.deepEqual(graded.topicStats.React, { total: 1, correct: 1, incorrect: 0 })
  assert.deepEqual(graded.topicStats.Node, { total: 2, correct: 1, incorrect: 1 })

  const fallback = buildDeterministicQuizFeedback(graded.topicStats, graded.score)
  assert.ok(!fallback.weaknesses.some(w => w.includes('AI Feedback Unavailable')))
})
