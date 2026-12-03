import { storage, db } from '../config/firebaseConfig.js'
import aiService from '../services/aiService.js'
import pdfParse from 'pdf-parse'
import logger from '../utils/logger.js'

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
const MAX_RESUME_AI_CHARS = 12000

const getFreshSignedUrl = async (resumePath) => {
  if (!resumePath) return null
  try {
    const bucket = storage.bucket()
    const file = bucket.file(resumePath)
    const [signedUrl] = await file.getSignedUrl({
      action: 'read',
      expires: Date.now() + SEVEN_DAYS_MS
    })
    return signedUrl
  } catch (err) {
    logger.warn({ err: err?.message }, 'Could not generate signed URL')
    return null
  }
}

export const uploadResume = async (req, res) => {
  try {
    const userId = req.user.uid
    const file = req.file

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    if (!file.buffer || file.buffer.subarray(0, 5).toString('utf8') !== '%PDF-') {
      return res.status(400).json({ error: 'Invalid PDF file.' })
    }

    // File Parsing: Extracting raw text from the uploaded PDF buffer using pdf-parse library
    let resumeText = ''
    try {
      const pdfData = await pdfParse(file.buffer)
      if (pdfData.numpages > 5) {
        return res.status(400).json({ error: 'Resume exceeds maximum length of 5 pages. Please upload a shorter resume.' })
      }
      resumeText = (pdfData.text || '').trim()
    } catch (pdfErr) {
      return res.status(400).json({ error: 'Could not read text from this PDF. It may be corrupted or a scanned image.' })
    }

    if (!resumeText) {
      return res.status(400).json({ error: 'Could not read text from this PDF. It may be a scanned image.' })
    }

    const safeFileName = (file.originalname || 'resume.pdf').replace(/[^a-zA-Z0-9._-]/g, '_')
    let url = null
    let fileName = null

    // Cloud Storage: Uploading the physical file to Firebase Storage bucket for persistence
    try {
      const bucket = storage.bucket()
      fileName = `resumes/${userId}/${Date.now()}_${safeFileName}`
      const fileUpload = bucket.file(fileName)

      await fileUpload.save(file.buffer, {
        metadata: { contentType: file.mimetype }
      })

      const [signedUrl] = await fileUpload.getSignedUrl({
        action: 'read',
        expires: Date.now() + SEVEN_DAYS_MS
      })
      url = signedUrl
    } catch (storageErr) {
      logger.warn({ err: storageErr?.message }, 'Storage upload skipped (check FIREBASE_STORAGE_BUCKET)')
    }

    // Store storage path only (not permanent signed URLs)
    await db.collection('users').doc(userId).set({
      resumePath: fileName || '',
      resumeText,
      resumeFileName: safeFileName,
      resumeUploadedAt: new Date().toISOString()
    }, { merge: true })

    res.json({
      message: 'Resume uploaded successfully',
      url,
      fileName: safeFileName
    })
  } catch (error) {
    logger.error({ err: error?.message }, 'Upload resume error')
    res.status(500).json({ error: error.message || 'Failed to upload resume' })
  }
}

export const analyzeResume = async (req, res) => {
  try {
    const userId = req.user.uid

    const userDoc = await db.collection('users').doc(userId).get()
    const userData = userDoc.data()

    if (!userData) {
      return res.status(400).json({ error: 'User not found' })
    }

    let resumeText = userData.resumeText || ''

    // If no cached text but we have a storage path, try downloading
    if (!resumeText && userData.resumePath) {
      try {
        const bucket = storage.bucket()
        const file = bucket.file(userData.resumePath)
        const [buffer] = await file.download()
        const pdfData = await pdfParse(buffer)
        resumeText = pdfData.text
      } catch (storageErr) {
        logger.warn({ err: storageErr?.message }, 'Could not download resume from storage')
      }
    }

    if (!resumeText || !resumeText.trim()) {
      return res.status(400).json({ error: 'No resume text found. Please upload your resume first.' })
    }

    const truncatedResumeText = resumeText.slice(0, MAX_RESUME_AI_CHARS)

    // AI Orchestration: Sending the extracted resume text and profile to the AI service for analysis
    let analysis
    try {
      analysis = await aiService.analyzeResume(truncatedResumeText, userData)
    } catch (aiError) {
      logger.error({ err: aiError?.message }, 'Resume AI analysis failed')
      return res.status(503).json({ error: 'AI analysis is temporarily unavailable. Please try again.' })
    }

    // Atomic Update: Saving the AI results into the user's document in Firestore
    await db.collection('users').doc(userId).set({
      resumeAnalysis: analysis,
      analyzedAt: new Date().toISOString()
    }, { merge: true })

    res.json(analysis)
  } catch (error) {
    logger.error({ err: error?.message }, 'Analyze resume error')
    res.status(500).json({ error: 'Failed to analyze resume' })
  }
}

export const getAnalysis = async (req, res) => {
  try {
    const userId = req.user.uid

    const userDoc = await db.collection('users').doc(userId).get()
    const userData = userDoc.data()

    if (!userData) {
      return res.status(404).json({ error: 'User not found' })
    }

    if (!userData.resumeAnalysis) {
      return res.status(404).json({ error: 'No analysis found' })
    }

    const resumeUrl = await getFreshSignedUrl(userData.resumePath)

    res.json({
      analysis: userData.resumeAnalysis,
      fileName: userData.resumeFileName || 'Resume',
      resumeUrl,
      uploadedAt: userData.resumeUploadedAt,
      analyzedAt: userData.analyzedAt
    })
  } catch (error) {
    logger.error({ err: error?.message }, 'Get resume analysis error')
    res.status(500).json({ error: error.message || 'Failed to get analysis' })
  }
}
