import { db } from '../config/firebaseConfig.js'
import aiService from '../services/aiService.js'
import logger from '../utils/logger.js'
import { createJobFitHandlers } from './jobFitHandlers.js'

export const { analyzeJobFit, getJobFitHistory } = createJobFitHandlers({ db, aiService, logger })
