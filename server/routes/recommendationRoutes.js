import express from 'express'
import { getLearningRecommendations } from '../controllers/recommendationController.js'

const router = express.Router()

router.get('/', getLearningRecommendations)

export default router
