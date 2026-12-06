import { analyzeJobFit, getJobFitHistory } from '../controllers/jobFitController.js'
import { createJobFitRouter } from './jobFitRouterFactory.js'

export default createJobFitRouter({ analyzeJobFit, getJobFitHistory })
