import { db } from '../config/firebaseConfig.js'
import aiService from '../services/aiService.js'
import { extractUserSkills, computeJobMatchScore, mapAdzunaJob } from '../utils/jobHelpers.js'
import logger from '../utils/logger.js'

const SIX_HOURS_MS = 6 * 60 * 60 * 1000
const ADZUNA_TIMEOUT_MS = 8000

export const getJobRecommendations = async (req, res) => {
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

    // Return cached recommendations if fresh (< 6h) and targetCareer is unchanged
    const cacheRef = db.collection('jobRecommendations').doc(userId)
    const cacheDoc = await cacheRef.get()
    if (cacheDoc.exists) {
      const cached = cacheDoc.data()
      const ageMs = Date.now() - new Date(cached.createdAt || 0).getTime()
      if (
        cached.targetCareer === userData.targetCareer &&
        ageMs < SIX_HOURS_MS &&
        Array.isArray(cached.jobs) &&
        cached.jobs.length > 0
      ) {
        return res.json({ jobs: cached.jobs, targetCareer: cached.targetCareer, cached: true })
      }
    }

    const skills = extractUserSkills(userData)

    const appId = process.env.ADZUNA_APP_ID
    const appKey = process.env.ADZUNA_APP_KEY

    let recommendations

    if (appId && appKey) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), ADZUNA_TIMEOUT_MS)
      try {
        const query = userData.targetCareer
        const country = process.env.ADZUNA_COUNTRY || 'in'

        const adzunaUrl = `https://api.adzuna.com/v1/api/jobs/${encodeURIComponent(country)}/search/1?app_id=${encodeURIComponent(appId)}&app_key=${encodeURIComponent(appKey)}&results_per_page=10&what=${encodeURIComponent(query)}&content-type=application/json`

        const response = await fetch(adzunaUrl, { signal: controller.signal })
        if (!response.ok) {
          throw new Error(`Adzuna API returned status ${response.status}`)
        }
        const data = await response.json()

        if (Array.isArray(data.results) && data.results.length > 0) {
          recommendations = {
            jobs: data.results.map(job => mapAdzunaJob(job, skills))
          }
        }
      } catch (apiErr) {
        logger.warn({ err: apiErr?.message }, 'Adzuna API error, falling back to AI')
      } finally {
        clearTimeout(timer)
      }
    }

    // Fallback to AI if real API failed or was not configured
    if (!recommendations) {
      const aiResult = await aiService.generateJobRecommendations(userData, skills)
      const aiJobs = Array.isArray(aiResult?.jobs) ? aiResult.jobs : []
      recommendations = {
        jobs: aiJobs.map(job => {
          const { matchScore, matchedSkills } = computeJobMatchScore(
            skills,
            job?.title,
            job?.description,
            job?.skills
          )
          return {
            title: job?.title || 'Untitled Role',
            company: job?.company || 'Unknown company',
            location: job?.location || 'Remote',
            type: job?.type || 'Full-time',
            salary: job?.salary || 'Not disclosed',
            description: job?.description || '',
            skills: Array.isArray(job?.skills) && job.skills.length > 0 ? job.skills : matchedSkills,
            matchedSkills,
            matchScore,
            link: job?.link || `https://www.google.com/search?q=${encodeURIComponent(`${job?.title || 'developer'} job`)}`
          }
        })
      }
    }

    await cacheRef.set({
      userId,
      targetCareer: userData.targetCareer,
      ...recommendations,
      createdAt: new Date().toISOString()
    })

    res.json(recommendations)
  } catch (error) {
    logger.error({ err: error?.message }, 'Get job recommendations error')
    res.status(500).json({ error: 'Failed to get job recommendations' })
  }
}
