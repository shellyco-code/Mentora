import { db } from '../config/firebaseConfig.js'

const toTimestamp = (value) => {
  const ts = new Date(value || 0).getTime()
  return Number.isNaN(ts) ? 0 : ts
}

export const getLatestQuizResult = async (userId) => {
  const snap = await db.collection('quizResults')
    .where('userId', '==', userId)
    .get()

  if (snap.empty) return null

  const docs = snap.docs
    .map(doc => ({ id: doc.id, ...doc.data() }))
    .sort((a, b) => toTimestamp(b.createdAt) - toTimestamp(a.createdAt))

  return docs[0]
}

export const getLatestRoadmapDoc = async (userId) => {
  const snap = await db.collection('roadmaps')
    .where('userId', '==', userId)
    .get()

  if (snap.empty) return null

  const docs = snap.docs
    .map(doc => ({ id: doc.id, data: doc.data() }))
    .sort((a, b) => toTimestamp(b.data.createdAt) - toTimestamp(a.data.createdAt))

  return docs[0]
}
