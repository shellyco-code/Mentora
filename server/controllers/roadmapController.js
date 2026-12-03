import { db } from '../config/firebaseConfig.js'
import aiService from '../services/aiService.js'
import { getLatestQuizResult, getLatestRoadmapDoc } from '../utils/firestoreHelpers.js'
import logger from '../utils/logger.js'

const buildFallbackRoadmap = (userData) => {
  const career = userData.targetCareer || 'Target Role'
  const candidateSkills = [
    ...(Array.isArray(userData.resumeAnalysis?.skillGaps) ? userData.resumeAnalysis.skillGaps : []),
    ...(Array.isArray(userData.skillsList) ? userData.skillsList : []),
    ...(typeof userData.skills === 'string'
      ? userData.skills.split(',').map(s => s.trim()).filter(Boolean)
      : [])
  ]
  const uniqueSkills = Array.from(new Set(candidateSkills.map(s => String(s).trim()).filter(Boolean)))
  const s1 = uniqueSkills[0] || `${career} Fundamentals`
  const s2 = uniqueSkills[1] || `${career} Tooling`
  const s3 = uniqueSkills[2] || `${career} Architecture`

  const searchLink = (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`

  return {
    title: `Career Roadmap for ${career}`,
    description: `A structured 6-month sample plan tailored to ${career} while AI generation is unavailable.`,
    isFallback: true,
    phases: [
      {
        title: `Phase 1: ${s1} & Core Foundations`,
        duration: 'Month 1-2',
        tasks: [
          {
            title: `Master ${s1}`,
            description: `Build a solid foundation in ${s1} required for ${career}.`,
            completed: false,
            resources: [{ name: `${s1} Guide`, url: searchLink(`${s1} official documentation tutorial`) }]
          },
          {
            title: `${career} Core Principles`,
            description: `Study essential concepts, workflows, and terminology for ${career}.`,
            completed: false,
            resources: [{ name: `${career} Fundamentals`, url: searchLink(`${career} roadmap fundamentals`) }]
          }
        ]
      },
      {
        title: `Phase 2: Applied ${s2} & Projects`,
        duration: 'Month 3-4',
        tasks: [
          {
            title: `Build with ${s2}`,
            description: `Apply ${s2} in hands-on exercises and small deliverables.`,
            completed: false,
            resources: [{ name: `${s2} Practice`, url: searchLink(`${s2} hands on tutorial`) }]
          },
          {
            title: `Intermediate ${career} Project`,
            description: `Create an end-to-end project demonstrating practical ${career} skills.`,
            completed: false,
            resources: [{ name: `${career} Project Ideas`, url: searchLink(`${career} portfolio project ideas`) }]
          }
        ]
      },
      {
        title: `Phase 3: ${s3} & Job Readiness`,
        duration: 'Month 5-6',
        tasks: [
          {
            title: `Deep Dive into ${s3}`,
            description: `Strengthen production readiness, testing, and optimization around ${s3}.`,
            completed: false,
            resources: [{ name: `${s3} Best Practices`, url: searchLink(`${s3} best practices`) }]
          },
          {
            title: `${career} Interview Prep`,
            description: `Review real-world case studies and mock interview questions for ${career}.`,
            completed: false,
            resources: [{ name: `${career} Interview Guide`, url: searchLink(`${career} interview preparation`) }]
          }
        ]
      }
    ]
  }
}

export const generateRoadmap = async (req, res) => {
  try {
    const userId = req.user.uid

    const userDoc = await db.collection('users').doc(userId).get()
    
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User profile not found. Please complete your profile first.' })
    }
    
    const userData = userDoc.data()

    if (!userData.targetCareer) {
      return res.status(400).json({ error: 'Please set your target career in profile first.' })
    }

    const latestQuiz = await getLatestQuizResult(userId)
    const quizData = latestQuiz ? (latestQuiz.results || latestQuiz) : null

    let skillGaps = []
    if (userData.resumeAnalysis && userData.resumeAnalysis.skillGaps) {
      skillGaps = userData.resumeAnalysis.skillGaps
    }

    let roadmap
    try {
      roadmap = await aiService.generateRoadmap(userData, quizData, skillGaps)
    } catch (aiError) {
      logger.warn({ err: aiError?.message }, 'Roadmap AI generation failed or timed out, returning sample plan')
      return res.json(buildFallbackRoadmap(userData))
    }

    const roadmapDoc = {
      userId,
      ...roadmap,
      createdAt: new Date().toISOString()
    }

    const existingRoadmap = await getLatestRoadmapDoc(userId)
    if (existingRoadmap) {
      await db.collection('roadmaps').doc(existingRoadmap.id).set(roadmapDoc)
    } else {
      await db.collection('roadmaps').add(roadmapDoc)
    }

    res.json(roadmapDoc)
  } catch (error) {
    logger.error({ err: error?.message }, 'Generate roadmap error')
    res.status(500).json({ error: 'Failed to generate roadmap' })
  }
}

export const getRoadmap = async (req, res) => {
  try {
    const userId = req.user.uid
    const latestRoadmap = await getLatestRoadmapDoc(userId)

    if (!latestRoadmap) {
      return res.status(404).json({ error: 'No roadmap found' })
    }

    res.json(latestRoadmap.data)
  } catch (error) {
    logger.error({ err: error?.message }, 'Get roadmap error')
    res.status(500).json({ error: 'Failed to get roadmap' })
  }
}

export const updateRoadmapTask = async (req, res) => {
  try {
    const userId = req.user.uid
    const { phaseIndex, taskIndex, completed } = req.body

    if (!Number.isInteger(phaseIndex) || !Number.isInteger(taskIndex) || typeof completed !== 'boolean') {
      return res.status(400).json({ error: 'phaseIndex (integer), taskIndex (integer), and completed (boolean) are required' })
    }

    const latestRoadmap = await getLatestRoadmapDoc(userId)
    if (!latestRoadmap) {
      return res.status(404).json({ error: 'No roadmap found' })
    }

    const roadmapData = latestRoadmap.data
    const phases = Array.isArray(roadmapData.phases)
      ? roadmapData.phases.map(phase => ({
          ...phase,
          tasks: Array.isArray(phase.tasks) ? phase.tasks.map(t => ({ ...t })) : []
        }))
      : []

    if (
      phaseIndex < 0 ||
      phaseIndex >= phases.length ||
      taskIndex < 0 ||
      taskIndex >= phases[phaseIndex].tasks.length
    ) {
      return res.status(400).json({ error: 'Invalid phaseIndex or taskIndex' })
    }

    phases[phaseIndex].tasks[taskIndex].completed = completed
    const updatedAt = new Date().toISOString()

    await db.collection('roadmaps').doc(latestRoadmap.id).update({
      phases,
      updatedAt
    })

    res.json({ ...roadmapData, phases, updatedAt })
  } catch (error) {
    logger.error({ err: error?.message }, 'Update roadmap task error')
    res.status(500).json({ error: 'Failed to update roadmap task' })
  }
}
