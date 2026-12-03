import { db } from '../config/firebaseConfig.js'
import { sanitizeProfilePayload, ProfileValidationError } from '../utils/profileValidator.js'
import logger from '../utils/logger.js'

const upsertUserProfile = async (userId, allowedData) => {
  const userRef = db.collection('users').doc(userId)
  const existingDoc = await userRef.get()
  const now = new Date().toISOString()

  const profileData = {
    ...allowedData,
    userId,
    ...(existingDoc.exists && existingDoc.data()?.createdAt ? {} : { createdAt: now }),
    updatedAt: now
  }

  await userRef.set(profileData, { merge: true })
  return profileData
}

export const createProfile = async (req, res) => {
  try {
    const userId = req.user.uid
    const allowedData = sanitizeProfilePayload(req.body)
    const profileData = await upsertUserProfile(userId, allowedData)

    res.status(201).json({
      message: 'Profile created successfully',
      profile: profileData
    })
  } catch (error) {
    if (error instanceof ProfileValidationError) {
      return res.status(400).json({ error: error.message })
    }
    logger.error({ err: error?.message }, 'Create profile error')
    res.status(500).json({ error: 'Failed to create profile' })
  }
}

export const getProfile = async (req, res) => {
  try {
    const userId = req.user.uid
    const doc = await db.collection('users').doc(userId).get()

    if (!doc.exists) {
      return res.status(404).json({ error: 'Profile not found' })
    }

    res.json(doc.data())
  } catch (error) {
    logger.error({ err: error?.message }, 'Get profile error')
    res.status(500).json({ error: 'Failed to get profile' })
  }
}

export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.uid
    const allowedData = sanitizeProfilePayload(req.body)
    const updates = await upsertUserProfile(userId, allowedData)

    res.json({
      message: 'Profile updated successfully',
      profile: updates
    })
  } catch (error) {
    if (error instanceof ProfileValidationError) {
      return res.status(400).json({ error: error.message })
    }
    logger.error({ err: error?.message }, 'Update profile error')
    res.status(500).json({ error: 'Failed to update profile' })
  }
}
