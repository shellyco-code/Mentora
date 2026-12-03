import { db } from '../config/firebaseConfig.js'
import { decodeHtmlEntities } from '../utils/htmlEntities.js'
import logger from '../utils/logger.js'

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000
const YOUTUBE_TIMEOUT_MS = 8000
const CACHE_VERSION = 2

const fetchCoursesForSkill = async (skill, apiKey) => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), YOUTUBE_TIMEOUT_MS)
  try {
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=2&q=${encodeURIComponent(`${skill} full course for beginners`)}&type=video&key=${encodeURIComponent(apiKey)}`
    const response = await fetch(url, { signal: controller.signal })
    const data = await response.json()

    if (!response.ok || data?.error) {
      const reason = data?.error?.message || `HTTP ${response.status}`
      logger.error({ skill, reason }, 'YouTube API error')
      return []
    }

    if (!Array.isArray(data?.items)) return []

    return data.items
      .filter(item => item?.id?.videoId)
      .map(item => ({
        title: decodeHtmlEntities(item.snippet?.title) || `${skill} Video Course`,
        provider: decodeHtmlEntities(item.snippet?.channelTitle) || 'YouTube',
        thumbnail: item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url || null,
        link: `https://www.youtube.com/watch?v=${item.id.videoId}`,
        type: 'Video Course',
        skill
      }))
  } catch (err) {
    logger.error({ skill, err: err?.message }, 'YouTube fetch error')
    return []
  } finally {
    clearTimeout(timer)
  }
}

export const getLearningRecommendations = async (req, res) => {
  try {
    const userId = req.user.uid
    const apiKey = process.env.YOUTUBE_API_KEY

    // Fetch user profile for context
    const userDoc = await db.collection('users').doc(userId).get()
    const userData = userDoc.data()

    if (!userData) {
      return res.status(400).json({ error: 'User profile not found.' })
    }

    // Determine target skills for recommendations
    let targetSkills = []

    if (Array.isArray(userData.resumeAnalysis?.skillGaps) && userData.resumeAnalysis.skillGaps.length > 0) {
      targetSkills = userData.resumeAnalysis.skillGaps.slice(0, 3)
    } else if (Array.isArray(userData.skillsList) && userData.skillsList.length > 0) {
      targetSkills = userData.skillsList.slice(0, 3)
    } else if (typeof userData.skills === 'string' && userData.skills.trim()) {
      targetSkills = userData.skills.split(',').map(s => s.trim()).filter(Boolean).slice(0, 3)
    } else if (userData.targetCareer) {
      targetSkills = [userData.targetCareer]
    } else {
      targetSkills = ['Full Stack Development', 'Data Structures', 'System Design']
    }

    const skillsKey = targetSkills.map(s => String(s).trim().toLowerCase()).sort().join('|')
    const cacheRef = db.collection('learningRecommendations').doc(userId)
    const cacheDoc = await cacheRef.get()

    if (cacheDoc.exists) {
      const cached = cacheDoc.data()
      const ageMs = Date.now() - new Date(cached.createdAt || 0).getTime()
      if (
        cached.cacheVersion === CACHE_VERSION &&
        cached.skillsKey === skillsKey &&
        ageMs < TWENTY_FOUR_HOURS_MS &&
        Array.isArray(cached.courses) &&
        cached.courses.length > 0
      ) {
        return res.json({ courses: cached.courses, cached: true })
      }
    }

    let allCourses = []

    if (apiKey) {
      const results = await Promise.all(
        targetSkills.map(skill => fetchCoursesForSkill(skill, apiKey))
      )
      allCourses = results.flat()
    }

    if (allCourses.length > 0) {
      await cacheRef.set({
        userId,
        cacheVersion: CACHE_VERSION,
        skillsKey,
        targetSkills,
        courses: allCourses,
        createdAt: new Date().toISOString()
      })
      return res.json({ courses: allCourses })
    }

    // Fallback if no API key or no results
    const fallbackCourses = targetSkills.map(skill => ({
      title: `${skill} Learning Resources`,
      provider: 'Community Search',
      link: `https://www.google.com/search?q=${encodeURIComponent(`${skill} tutorials`)}`,
      type: 'Learning Path',
      skill
    }))

    res.json({ courses: fallbackCourses, isFallback: true })
  } catch (error) {
    logger.error({ err: error?.message }, 'Get recommendations error')
    res.status(500).json({ error: 'Failed to fetch recommendations' })
  }
}
