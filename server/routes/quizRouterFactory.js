import express from 'express'
import { validateRequest } from '../middlewares/validateRequest.js'
import {
  emptyQuerySchema,
  quizQuestionsQuerySchema,
  quizSubmitBodySchema
} from '../utils/requestSchemas.js'

export const createQuizRouter = ({ getQuestions, submitQuiz }) => {
  const router = express.Router()

  router.get('/questions', validateRequest({ query: quizQuestionsQuerySchema }), getQuestions)
  router.post('/submit', validateRequest({ query: emptyQuerySchema, body: quizSubmitBodySchema }), submitQuiz)

  return router
}
