import { db } from '../config/firebaseConfig.js'
import aiService from '../services/aiService.js'
import { getLatestQuizResult } from '../utils/firestoreHelpers.js'
import logger from '../utils/logger.js'
import { createQuizHandlers } from './quizHandlers.js'

export const { getQuestions, submitQuiz } = createQuizHandlers({
  db,
  aiService,
  logger,
  getLatestQuizResult
})
