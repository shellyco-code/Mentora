import { extractUserSkills } from '../utils/jobHelpers.js'
import { sanitizeJobFitInput, computeDeterministicJobFit } from '../utils/jobFitHelpers.js'

const MAX_HISTORY_ITEMS = 10
const MAX_RESUME_CHARS = 12000

const sortByCreatedDesc = (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()

export const createJobFitHandlers = ({ db, aiService, logger }) => {
  const pruneOldJobFits = async (userId) => {
    const snapshot = await db.collection('jobFits').where('userId', '==', userId).get()
    if (snapshot.size <= MAX_HISTORY_ITEMS) return

    const docs = snapshot.docs
      .map(doc => ({ id: doc.id, ref: doc.ref, createdAt: doc.data()?.createdAt }))
      .sort(sortByCreatedDesc)

    const stale = docs.slice(MAX_HISTORY_ITEMS)
    await Promise.all(stale.map(item => item.ref.delete()))
  }

  const analyzeJobFit = async (req, res) => {
    try {
      const userId = req.user.uid
      const sanitized = sanitizeJobFitInput(req.body)
      if (sanitized.error) {
        return res.status(400).json({ error: sanitized.error })
      }

      const { jobDescription, jobTitle, company } = sanitized

      const userDoc = await db.collection('users').doc(userId).get()
      const userData = userDoc.exists ? userDoc.data() : {}

      const resumeText = typeof userData.resumeText === 'string'
        ? userData.resumeText.trim().slice(0, MAX_RESUME_CHARS)
        : ''
      const skills = extractUserSkills(userData)

      if (!resumeText && skills.length === 0) {
        return res.status(400).json({ error: 'Upload your resume first', code: 'NO_RESUME' })
      }

      const deterministic = computeDeterministicJobFit(jobDescription, skills, resumeText)

      let enrichment = {
        summary: '',
        strengths: [],
        bulletSuggestions: [],
        learningPlan: []
      }
      let aiUnavailable = false

      try {
        enrichment = await aiService.analyzeJobFit({
          jobDescription,
          jobTitle,
          company,
          resumeText,
          skills,
          targetCareer: userData.targetCareer || '',
          deterministic
        })
      } catch (aiErr) {
        logger?.warn?.({ reqId: req.id, err: aiErr?.message }, 'Job fit AI enrichment failed, returning deterministic score')
        aiUnavailable = true
      }

      const createdAt = new Date().toISOString()
      const displayTitle = jobTitle || 'Untitled role'

      const record = {
        userId,
        jobTitle: displayTitle,
        company,
        jobDescriptionExcerpt: jobDescription.slice(0, 500),
        matchScore: deterministic.matchScore,
        matchedKeywords: deterministic.matchedKeywords,
        missingKeywords: deterministic.missingKeywords,
        summary: enrichment.summary,
        aiUnavailable,
        createdAt
      }

      const docRef = await db.collection('jobFits').add(record)
      await pruneOldJobFits(userId).catch((pruneErr) => {
        logger?.warn?.({ reqId: req.id, err: pruneErr?.message }, 'Failed to prune old job fit history')
      })

      return res.json({
        id: docRef.id,
        jobTitle: displayTitle,
        company,
        matchScore: deterministic.matchScore,
        matchedKeywords: deterministic.matchedKeywords,
        missingKeywords: deterministic.missingKeywords,
        scoreBreakdown: deterministic.scoreBreakdown,
        summary: enrichment.summary,
        strengths: enrichment.strengths,
        bulletSuggestions: enrichment.bulletSuggestions,
        learningPlan: enrichment.learningPlan,
        aiUnavailable,
        createdAt
      })
    } catch (err) {
      logger?.error?.({ reqId: req.id, err: err?.message }, 'Job fit analysis error')
      return res.status(500).json({ error: 'Failed to analyze job fit.' })
    }
  }

  const getJobFitHistory = async (req, res) => {
    try {
      const userId = req.user.uid
      const snapshot = await db.collection('jobFits').where('userId', '==', userId).get()

      const history = snapshot.docs
        .map(doc => {
          const data = doc.data()
          return {
            id: doc.id,
            jobTitle: data.jobTitle || 'Untitled role',
            company: data.company || '',
            jobDescriptionExcerpt: data.jobDescriptionExcerpt || '',
            matchScore: typeof data.matchScore === 'number' ? data.matchScore : 0,
            matchedKeywords: Array.isArray(data.matchedKeywords) ? data.matchedKeywords : [],
            missingKeywords: Array.isArray(data.missingKeywords) ? data.missingKeywords : [],
            summary: data.summary || '',
            aiUnavailable: Boolean(data.aiUnavailable),
            createdAt: data.createdAt || null
          }
        })
        .sort(sortByCreatedDesc)
        .slice(0, MAX_HISTORY_ITEMS)

      return res.json({ history })
    } catch (err) {
      logger?.error?.({ reqId: req.id, err: err?.message }, 'Job fit history error')
      return res.status(500).json({ error: 'Failed to load job fit history.' })
    }
  }

  return { analyzeJobFit, getJobFitHistory }
}
