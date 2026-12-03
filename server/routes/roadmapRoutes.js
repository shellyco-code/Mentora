import express from 'express'
import { generateRoadmap, getRoadmap, updateRoadmapTask } from '../controllers/roadmapController.js'
import { validateRequest } from '../middlewares/validateRequest.js'
import { emptyQuerySchema, roadmapTaskUpdateBodySchema } from '../utils/requestSchemas.js'

const router = express.Router()

router.post('/generate', generateRoadmap)
router.get('/', getRoadmap)
router.put('/task', validateRequest({ query: emptyQuerySchema, body: roadmapTaskUpdateBodySchema }), updateRoadmapTask)

export default router
