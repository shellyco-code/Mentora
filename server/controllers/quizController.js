import { db } from '../config/firebaseConfig.js'
import aiService from '../services/aiService.js'
import { getLatestQuizResult } from '../utils/firestoreHelpers.js'
import {
  validateQuizQuestions,
  gradeQuiz,
  buildDeterministicQuizFeedback
} from '../utils/quizHelpers.js'
import logger from '../utils/logger.js'

const createQuizSessionAndRespond = async (res, { userId, career, difficulty, rawQuestions, note }) => {
  const validatedQuestions = validateQuizQuestions(rawQuestions)
  const sessionRef = await db.collection('quizSessions').add({
    userId,
    career,
    difficulty,
    questions: validatedQuestions,
    createdAt: new Date().toISOString()
  })

  const clientQuestions = validatedQuestions.map(({ correctAnswer, ...rest }) => rest)
  const payload = {
    quizId: sessionRef.id,
    questions: clientQuestions,
    difficulty
  }
  if (note) payload.note = note

  return res.json(payload)
}

export const getQuestions = async (req, res) => {
  try {
    const userId = req.user.uid
    const { career } = req.query
    if (!career) {
      return res.status(400).json({ error: 'Career parameter is required' })
    }

    // Adaptive difficulty based on previous score
    let difficulty = 'intermediate'
    try {
      const latestQuiz = await getLatestQuizResult(userId)

      // Adaptive Difficulty: Adjusting the quiz level based on the user's previous performance (Personalization)
      if (latestQuiz) {
        const lastScore = latestQuiz.results?.score ?? latestQuiz.score ?? 0
        if (lastScore > 80) difficulty = 'advanced'
        else if (lastScore < 40) difficulty = 'beginner'
      }
    } catch (err) {
      logger.warn({ err: err?.message }, 'Could not fetch last quiz score for difficulty')
    }

    let completedTasks = []
    try {
      const progressDoc = await db.collection('progress').doc(userId).get()
      if (progressDoc.exists) {
        const pData = progressDoc.data()
        if (pData.dailyTasks && Array.isArray(pData.dailyTasks)) {
          completedTasks = pData.dailyTasks.filter(t => t.completed).map(t => t.title)
        }
      }
    } catch (err) {
      logger.warn({ err: err?.message }, 'Could not fetch completed tasks for quiz context')
    }

    try {
      const result = await aiService.generateQuizQuestions(career, difficulty, completedTasks)
      return await createQuizSessionAndRespond(res, {
        userId,
        career,
        difficulty,
        rawQuestions: result.questions
      })
    } catch (aiErr) {
      logger.error({ err: aiErr?.message }, 'AI quiz question generation failed')
      return res.status(503).json({ error: 'AI quiz generation is temporarily unavailable. Please try again.' })
    }
  } catch (error) {
    logger.error({ err: error?.message }, 'Get questions error')
    res.status(500).json({ error: error?.message || 'Failed to generate questions' })
  }
}

export const submitQuiz = async (req, res) => {
  try {
    const userId = req.user.uid
    const { quizId, answers } = req.body

    if (!quizId || typeof quizId !== 'string') {
      return res.status(400).json({ error: 'quizId is required' })
    }
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
      return res.status(400).json({ error: 'answers object is required' })
    }

    const sessionDoc = await db.collection('quizSessions').doc(quizId).get()
    if (!sessionDoc.exists) {
      return res.status(404).json({ error: 'Quiz session not found' })
    }

    const session = sessionDoc.data()
    if (session.userId !== userId) {
      return res.status(403).json({ error: 'Forbidden: quiz session belongs to another user' })
    }

    const { score, correctCount, total, topicStats, review } = gradeQuiz(session.questions, answers)

    let aiFeedback = null
    try {
      aiFeedback = await aiService.evaluateQuizResults({
        career: session.career,
        difficulty: session.difficulty,
        score,
        correctCount,
        total,
        topicStats
      })
    } catch (err) {
      logger.warn({ err: err?.message }, 'Quiz feedback AI call failed, using deterministic feedback')
      aiFeedback = null
    }

    const deterministicFeedback = buildDeterministicQuizFeedback(topicStats, score)
    const results = {
      score,
      correctCount,
      total,
      topicStats,
      feedback: deterministicFeedback.feedback,
      strengths: aiFeedback?.strengths || deterministicFeedback.strengths,
      weaknesses: aiFeedback?.weaknesses || deterministicFeedback.weaknesses,
      recommendations: aiFeedback?.recommendations || deterministicFeedback.recommendations
    }

    // Data Persistence: Storing the quiz attempt details in the 'quizResults' collection
    const quizResult = {
      userId,
      quizId,
      career: session.career,
      difficulty: session.difficulty,
      questions: session.questions,
      answers,
      results,
      review,
      createdAt: new Date().toISOString()
    }

    await db.collection('quizResults').add(quizResult)

    // Profile Enrichment: Updating the main user document with the latest score for tracking
    const userDoc = await db.collection('users').doc(userId).get()
    if (userDoc.exists) {
      await db.collection('users').doc(userId).update({
        lastQuizScore: results.score,
        quizTakenAt: new Date().toISOString()
      })
    }

    // Gamification: Synchronizing the skill score with the user's overall progress dashboard
    await db.collection('progress').doc(userId).set({
      skillScore: results.score,
      updatedAt: new Date().toISOString()
    }, { merge: true })

    res.json({ ...results, review })
  } catch (error) {
    logger.error({ err: error?.message }, 'Submit quiz error')
    res.status(500).json({ error: 'Failed to submit quiz' })
  }
}
