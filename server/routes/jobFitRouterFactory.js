import express from 'express'
import { validateRequest } from '../middlewares/validateRequest.js'
import { emptyQuerySchema, jobFitAnalyzeBodySchema } from '../utils/requestSchemas.js'

export const createJobFitRouter = ({ analyzeJobFit, getJobFitHistory }) => {
  const router = express.Router()

  router.post('/analyze', validateRequest({ query: emptyQuerySchema, body: jobFitAnalyzeBodySchema }), analyzeJobFit)
  router.get('/history', getJobFitHistory)

  return router
}
