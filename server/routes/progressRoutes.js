import express from 'express'
import { getProgress, generateDailyTasks, updateTaskProgress } from '../controllers/progressController.js'
import { validateRequest } from '../middlewares/validateRequest.js'
import { emptyQuerySchema, progressTaskUpdateBodySchema } from '../utils/requestSchemas.js'

const router = express.Router()

router.get('/', getProgress)
router.post('/generate', generateDailyTasks)
router.put('/task', validateRequest({ query: emptyQuerySchema, body: progressTaskUpdateBodySchema }), updateTaskProgress)

export default router
