import { db } from '../config/firebaseConfig.js'
import aiService from '../services/aiService.js'
import { getLatestQuizResult, getLatestRoadmapDoc } from '../utils/firestoreHelpers.js'
import { calculateStreak } from '../utils/progressHelpers.js'
import logger from '../utils/logger.js'

export const getProgress = async (req, res) => {
  try {
    const userId = req.user.uid
    const progressDoc = await db.collection('progress').doc(userId).get()

    if (!progressDoc.exists) {
      const initialProgress = {
        userId,
        overallProgress: 0,
        completedTasks: 0,
        totalTasks: 0,
        skillScore: 0,
        dailyTasks: [],
        activityDates: [],
        recentActivities: []
      }
      await db.collection('progress').doc(userId).set(initialProgress)
      return res.json({ ...initialProgress, streak: 0 })
    }

    const data = progressDoc.data()
    const streak = calculateStreak(data.activityDates || [])

    res.json({ ...data, streak })
  } catch (error) {
    logger.error({ err: error?.message }, 'Get progress error')
    res.status(500).json({ error: 'Failed to get progress' })
  }
}

export const generateDailyTasks = async (req, res) => {
  try {
    const userId = req.user.uid

    // Fetch profile
    const userDoc = await db.collection('users').doc(userId).get()
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'Profile not found. Please complete your profile first.' })
    }
    const profile = userDoc.data()

    // Fetch latest quiz result — sorted in memory to avoid composite index requirement
    const latestQuiz = await getLatestQuizResult(userId)
    const quizResults = latestQuiz ? (latestQuiz.results || latestQuiz) : null

    // Fetch latest roadmap
    const latestRoadmap = await getLatestRoadmapDoc(userId)
    const roadmap = latestRoadmap ? latestRoadmap.data : null

    let skillGaps = []
    if (profile.resumeAnalysis && profile.resumeAnalysis.skillGaps) {
      skillGaps = profile.resumeAnalysis.skillGaps
    }

    // Fetch existing progress doc to preserve activityDates, recentActivities, and skillScore
    const existingProgressDoc = await db.collection('progress').doc(userId).get()
    const existingProgress = existingProgressDoc.exists ? existingProgressDoc.data() : {}
    const resolvedSkillScore = quizResults?.score ?? existingProgress.skillScore ?? 0

    try {
      const result = await aiService.generateDailyTasks(profile, quizResults, roadmap, skillGaps)
      const tasks = result.tasks

      const normalizedTasks = tasks.map((t, i) => ({
        id: t.id || `t${i + 1}`,
        title: t.title || `Task ${i + 1}`,
        description: t.description || '',
        type: t.type || 'Learning',
        duration: t.duration || '30 min',
        priority: t.priority || 'medium',
        completed: t.completed || false
      }))

      const completedCount = normalizedTasks.filter(t => t.completed).length
      const overallProgress = normalizedTasks.length > 0 ? Math.round((completedCount / normalizedTasks.length) * 100) : 0

      const progressData = {
        userId,
        dailyTasks: normalizedTasks,
        totalTasks: normalizedTasks.length,
        completedTasks: completedCount,
        overallProgress,
        skillScore: resolvedSkillScore,
        generatedAt: new Date().toISOString(),
        ...(existingProgressDoc.exists ? {} : { activityDates: [], recentActivities: [] })
      }

      await db.collection('progress').doc(userId).set(progressData, { merge: true })
      const activityDates = existingProgress.activityDates || []
      const recentActivities = existingProgress.recentActivities || []
      return res.json({
        ...progressData,
        activityDates,
        recentActivities,
        streak: calculateStreak(activityDates)
      })
    } catch (err) {
      logger.warn({ err: err?.message }, 'Generate daily tasks AI failed; returning fallback sample')
    }

    // Return dynamic sample plan without saving to Firestore

    const career = profile.targetCareer || 'Software Development'
    const candidateSkills =
      Array.isArray(profile.resumeAnalysis?.skillGaps) && profile.resumeAnalysis.skillGaps.length > 0
        ? profile.resumeAnalysis.skillGaps
        : Array.isArray(profile.skillsList) && profile.skillsList.length > 0
          ? profile.skillsList
          : typeof profile.skills === 'string'
            ? profile.skills.split(',').map(s => s.trim()).filter(Boolean)
            : []
    const cleanedSkills = candidateSkills.map(s => String(s).trim()).filter(Boolean)
    const fallbackSkills = ['Core Fundamentals', 'Applied Practice', 'System Concepts']
    const skills = [
      cleanedSkills[0] || fallbackSkills[0],
      cleanedSkills[1] || fallbackSkills[1],
      cleanedSkills[2] || fallbackSkills[2]
    ]

    const fallbackTasks = [
      { id: 't1', title: `Review ${skills[0]} Fundamentals`, description: `Deep dive into the core concepts of ${skills[0]} for a ${career} role.`, type: 'Learning', duration: '45 min', priority: 'high', completed: false },
      { id: 't2', title: `Practice ${skills[1]} Implementation`, description: `Build a small focused exercise applying ${skills[1]} in ${career}.`, type: 'Practice', duration: '60 min', priority: 'high', completed: false },
      { id: 't3', title: `Read ${career} Best Practices`, description: `Study industry-standard documentation and patterns for ${career}.`, type: 'Reading', duration: '30 min', priority: 'medium', completed: false },
      { id: 't4', title: `${skills[2]} Problem Solving`, description: `Work through practical scenarios involving ${skills[2]}.`, type: 'Practice', duration: '45 min', priority: 'medium', completed: false },
      { id: 't5', title: `${career} Project Documentation`, description: 'Update a portfolio project with clear architecture notes and README.', type: 'Project', duration: '60 min', priority: 'high', completed: false },
      { id: 't6', title: 'Code Review & Refactoring', description: 'Review recent work and improve clarity, edge-case handling, and tests.', type: 'Practice', duration: '30 min', priority: 'low', completed: false },
      { id: 't7', title: `${career} System Architecture`, description: `Study how production ${career} workflows are designed and scaled.`, type: 'Learning', duration: '45 min', priority: 'medium', completed: false }
    ]
    const activityDates = existingProgress.activityDates || []
    const recentActivities = existingProgress.recentActivities || []
    return res.json({
      userId,
      dailyTasks: fallbackTasks,
      totalTasks: fallbackTasks.length,
      completedTasks: 0,
      overallProgress: 0,
      skillScore: resolvedSkillScore,
      generatedAt: new Date().toISOString(),
      activityDates,
      recentActivities,
      streak: calculateStreak(activityDates),
      isFallback: true
    })
  } catch (error) {
    logger.error({ err: error?.message }, 'Generate daily tasks error')
    res.status(500).json({ error: 'Failed to generate tasks. Please try again later.' })
  }
}

export const updateTaskProgress = async (req, res) => {
  try {
    const userId = req.user.uid
    const { taskId, completed } = req.body

    if (typeof taskId !== 'string' || !taskId.trim() || typeof completed !== 'boolean') {
      return res.status(400).json({ error: 'taskId (string) and completed (boolean) are required' })
    }

    const progressDoc = await db.collection('progress').doc(userId).get()
    if (!progressDoc.exists) {
      return res.status(404).json({ error: 'Progress not found' })
    }
    const progressData = progressDoc.data()
    const existingTasks = Array.isArray(progressData.dailyTasks) ? progressData.dailyTasks : []
    const targetTask = existingTasks.find(t => t.id === taskId)

    if (!targetTask) {
      return res.status(404).json({ error: 'Task not found' })
    }

    const updatedTasks = existingTasks.map(task =>
      task.id === taskId ? { ...task, completed } : task
    )

    const completedCount = updatedTasks.filter(t => t.completed).length
    const overallProgress = updatedTasks.length > 0
      ? Math.round((completedCount / updatedTasks.length) * 100)
      : 0

    const now = new Date().toISOString()
    const today = now.slice(0, 10)
    const activityDates = Array.isArray(progressData.activityDates) ? [...progressData.activityDates] : []
    let recentActivities = Array.isArray(progressData.recentActivities) ? [...progressData.recentActivities] : []

    if (completed) {
      if (!activityDates.includes(today)) {
        activityDates.push(today)
      }
      recentActivities = [
        { type: 'task_completed', title: targetTask.title, at: now },
        ...recentActivities
      ].slice(0, 20)
    }

    const updatePayload = {
      dailyTasks: updatedTasks,
      completedTasks: completedCount,
      overallProgress,
      activityDates,
      recentActivities,
      updatedAt: now
    }

    await db.collection('progress').doc(userId).update(updatePayload)

    res.json({
      ...progressData,
      ...updatePayload,
      streak: calculateStreak(activityDates)
    })
  } catch (error) {
    logger.error({ err: error?.message }, 'Update progress error')
    res.status(500).json({ error: 'Failed to update progress' })
  }
}
