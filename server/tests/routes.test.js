import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { createVerifyToken } from '../middlewares/verifyTokenFactory.js'
import { createJobFitHandlers } from '../controllers/jobFitHandlers.js'
import { createJobFitRouter } from '../routes/jobFitRouterFactory.js'
import { createQuizHandlers } from '../controllers/quizHandlers.js'
import { createQuizRouter } from '../routes/quizRouterFactory.js'

const createMockFirestore = (seed = {}) => {
  const store = new Map()
  let seq = 1

  for (const [col, docs] of Object.entries(seed)) {
    const colMap = new Map()
    for (const [id, data] of Object.entries(docs)) {
      colMap.set(id, structuredClone(data))
    }
    store.set(col, colMap)
  }

  const getCollectionMap = (name) => {
    if (!store.has(name)) store.set(name, new Map())
    return store.get(name)
  }

  const makeDocRef = (colName, id) => ({
    id,
    get: async () => {
      const col = getCollectionMap(colName)
      const data = col.get(id)
      return {
        id,
        exists: data !== undefined,
        data: () => (data !== undefined ? structuredClone(data) : undefined)
      }
    },
    set: async (data, opts = {}) => {
      const col = getCollectionMap(colName)
      const prev = opts.merge && col.has(id) ? col.get(id) : {}
      col.set(id, structuredClone({ ...prev, ...data }))
    },
    update: async (patch) => {
      const col = getCollectionMap(colName)
      const prev = col.get(id) || {}
      col.set(id, structuredClone({ ...prev, ...patch }))
    },
    delete: async () => {
      getCollectionMap(colName).delete(id)
    }
  })

  return {
    _store: store,
    collection: (colName) => ({
      doc: (id) => makeDocRef(colName, id),
      add: async (data) => {
        const id = `${colName}_${seq++}`
        getCollectionMap(colName).set(id, structuredClone(data))
        return makeDocRef(colName, id)
      },
      where: (field, op, value) => ({
        get: async () => {
          assert.equal(op, '==')
          const matches = []
          for (const [id, docData] of getCollectionMap(colName).entries()) {
            if (docData?.[field] === value) {
              matches.push({
                id,
                ref: makeDocRef(colName, id),
                data: () => structuredClone(docData)
              })
            }
          }
          return {
            empty: matches.length === 0,
            size: matches.length,
            docs: matches
          }
        }
      })
    })
  }
}

const startTestServer = async ({ db, aiService, authVerifier }) => {
  const app = express()
  app.use(express.json())

  const verifyToken = createVerifyToken(authVerifier)
  const jobFitHandlers = createJobFitHandlers({ db, aiService })
  const quizHandlers = createQuizHandlers({
    db,
    aiService,
    getLatestQuizResult: async () => null
  })

  app.use(['/api/jobfit', '/api/quiz'], verifyToken)
  app.use('/api/jobfit', createJobFitRouter(jobFitHandlers))
  app.use('/api/quiz', createQuizRouter(quizHandlers))

  const server = await new Promise((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv))
  })
  const { port } = server.address()
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve))
  }
}

test('auth middleware rejects missing or invalid bearer tokens and allows valid tokens', async () => {
  const db = createMockFirestore({
    users: {
      user_1: {
        resumeText: 'Built React, TypeScript, and Node.js services.',
        skillsList: ['React', 'Node.js']
      }
    }
  })
  const authVerifier = {
    verifyIdToken: async (token) => {
      if (token !== 'valid-token') throw new Error('bad token')
      return { uid: 'user_1' }
    }
  }
  const aiService = {
    analyzeJobFit: async () => ({
      summary: 'Strong overlap on frontend and backend fundamentals.',
      strengths: ['React and Node.js experience matches core stack'],
      bulletSuggestions: [{ focus: 'API work', suggestion: 'Highlight Node.js REST endpoints' }],
      learningPlan: []
    })
  }

  const srv = await startTestServer({ db, aiService, authVerifier })
  try {
    const missingTokenRes = await fetch(`${srv.baseUrl}/api/jobfit/history`)
    assert.equal(missingTokenRes.status, 401)
    assert.deepEqual(await missingTokenRes.json(), { error: 'No token provided' })

    const invalidTokenRes = await fetch(`${srv.baseUrl}/api/jobfit/history`, {
      headers: { Authorization: 'Bearer nope' }
    })
    assert.equal(invalidTokenRes.status, 401)
    assert.deepEqual(await invalidTokenRes.json(), { error: 'Invalid token' })

    const okRes = await fetch(`${srv.baseUrl}/api/jobfit/history`, {
      headers: { Authorization: 'Bearer valid-token' }
    })
    assert.equal(okRes.status, 200)
    assert.deepEqual(await okRes.json(), { history: [] })
  } finally {
    await srv.close()
  }
})

test('/api/jobfit/analyze enforces 200-8000 chars, checks NO_RESUME, and handles AI fallback gracefully', async () => {
  const db = createMockFirestore({
    users: {
      user_with_resume: {
        targetCareer: 'Full Stack Developer',
        skillsList: ['React', 'Node.js', 'PostgreSQL'],
        resumeText: 'Developed React UIs and Node.js APIs backed by PostgreSQL.'
      },
      user_without_resume: {
        targetCareer: 'Full Stack Developer'
      }
    }
  })

  let currentUid = 'user_with_resume'
  const authVerifier = { verifyIdToken: async () => ({ uid: currentUid }) }
  const aiService = {
    analyzeJobFit: async () => {
      throw new Error('Simulated Groq outage')
    }
  }

  const srv = await startTestServer({ db, aiService, authVerifier })
  try {
    const shortRes = await fetch(`${srv.baseUrl}/api/jobfit/analyze`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ok',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ jobDescription: 'Too short' })
    })
    assert.equal(shortRes.status, 400)
    const shortBody = await shortRes.json()
    assert.ok(Array.isArray(shortBody.details) && shortBody.details.length > 0)

    const longRes = await fetch(`${srv.baseUrl}/api/jobfit/analyze`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ok',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ jobDescription: 'a'.repeat(8001) })
    })
    assert.equal(longRes.status, 400)

    currentUid = 'user_without_resume'
    const validJd = `${'Seeking a Full Stack Engineer fluent in React, Node.js, PostgreSQL, and Docker. '.repeat(4)}`
    const noResumeRes = await fetch(`${srv.baseUrl}/api/jobfit/analyze`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ok',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ jobDescription: validJd })
    })
    assert.equal(noResumeRes.status, 400)
    assert.deepEqual(await noResumeRes.json(), { error: 'Upload your resume first', code: 'NO_RESUME' })

    currentUid = 'user_with_resume'
    const fallbackRes = await fetch(`${srv.baseUrl}/api/jobfit/analyze`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ok',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        jobTitle: 'Backend Engineer',
        company: 'Acme',
        jobDescription: validJd
      })
    })
    assert.equal(fallbackRes.status, 200)
    const fallbackBody = await fallbackRes.json()
    assert.equal(fallbackBody.aiUnavailable, true)
    assert.equal(fallbackBody.matchScore, fallbackBody.scoreBreakdown.matchScore)
    assert.ok(fallbackBody.matchScore > 0 && fallbackBody.matchScore < 100)
    assert.ok(fallbackBody.matchedKeywords.includes('React'))
    assert.ok(fallbackBody.matchedKeywords.includes('Node.js'))
    assert.ok(fallbackBody.missingKeywords.includes('Docker'))
  } finally {
    await srv.close()
  }
})

test('/api/quiz/questions hides correctAnswer and /api/quiz/submit grades server-side with ownership check', async () => {
  const db = createMockFirestore({
    users: {
      quiz_user: { targetCareer: 'Backend Developer' }
    }
  })
  let uid = 'quiz_user'
  const authVerifier = { verifyIdToken: async () => ({ uid }) }
  const aiService = {
    generateQuizQuestions: async () => ({
      questions: [
        {
          id: 1,
          question: 'Which HTTP status code indicates an unauthenticated request?',
          options: ['200', '401', '404', '500'],
          correctAnswer: '401',
          topic: 'HTTP'
        },
        {
          id: 2,
          question: 'Which database command adds a row in SQL?',
          options: ['INSERT', 'SELECT', 'DROP', 'ALTER'],
          correctAnswer: 'INSERT',
          topic: 'SQL'
        }
      ]
    }),
    evaluateQuizResults: async () => ({
      strengths: ['Strong SQL fundamentals'],
      weaknesses: ['Review HTTP status codes'],
      recommendations: ['Read MDN HTTP status reference']
    })
  }

  const srv = await startTestServer({ db, aiService, authVerifier })
  try {
    const qRes = await fetch(`${srv.baseUrl}/api/quiz/questions?career=Backend%20Developer`, {
      headers: { Authorization: 'Bearer ok' }
    })
    assert.equal(qRes.status, 200)
    const qBody = await qRes.json()
    assert.ok(qBody.quizId)
    assert.equal(qBody.questions.length, 2)
    for (const q of qBody.questions) {
      assert.equal(Object.hasOwn(q, 'correctAnswer'), false)
    }

    // Wrong user cannot submit another user's quiz session
    uid = 'other_user'
    const q1Id = qBody.questions[0].id
    const q2Id = qBody.questions[1].id
    const forbiddenRes = await fetch(`${srv.baseUrl}/api/quiz/submit`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ok',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        quizId: qBody.quizId,
        answers: { [q1Id]: '401', [q2Id]: 'INSERT' }
      })
    })
    assert.equal(forbiddenRes.status, 403)

    // Owner submits 1 right, 1 wrong -> 50%
    uid = 'quiz_user'
    const submitRes = await fetch(`${srv.baseUrl}/api/quiz/submit`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ok',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        quizId: qBody.quizId,
        answers: { [q1Id]: '200', [q2Id]: 'INSERT' }
      })
    })
    assert.equal(submitRes.status, 200)
    const submitBody = await submitRes.json()
    assert.equal(submitBody.score, 50)
    assert.equal(submitBody.correctCount, 1)
    assert.equal(submitBody.total, 2)
    assert.equal(submitBody.review.length, 2)
    assert.equal(submitBody.review[0].isCorrect, false)
    assert.equal(submitBody.review[0].correctAnswer, '401')
    assert.equal(submitBody.review[1].isCorrect, true)
  } finally {
    await srv.close()
  }
})
