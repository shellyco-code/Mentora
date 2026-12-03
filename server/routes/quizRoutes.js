import express from 'express'
import { getQuestions, submitQuiz } from '../controllers/quizController.js'
import { validateRequest } from '../middlewares/validateRequest.js'
import {
  emptyQuerySchema,
  quizQuestionsQuerySchema,
  quizSubmitBodySchema
} from '../utils/requestSchemas.js'

const router = express.Router()

router.get('/questions', validateRequest({ query: quizQuestionsQuerySchema }), getQuestions)
router.post('/submit', validateRequest({ query: emptyQuerySchema, body: quizSubmitBodySchema }), submitQuiz)

export default router
