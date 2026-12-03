import express from 'express'
import { analyzeJobFit, getJobFitHistory } from '../controllers/jobFitController.js'
import { validateRequest } from '../middlewares/validateRequest.js'
import { emptyQuerySchema, jobFitAnalyzeBodySchema } from '../utils/requestSchemas.js'

const router = express.Router()

router.post('/analyze', validateRequest({ query: emptyQuerySchema, body: jobFitAnalyzeBodySchema }), analyzeJobFit)
router.get('/history', getJobFitHistory)

export default router
