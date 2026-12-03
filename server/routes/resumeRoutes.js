import express from 'express'
import multer from 'multer'
import { uploadResume, analyzeResume, getAnalysis } from '../controllers/resumeController.js'
import { validateRequest } from '../middlewares/validateRequest.js'
import { emptyBodySchema, emptyQuerySchema } from '../utils/requestSchemas.js'

const router = express.Router()

// Multer Setup: Memory storage with 5MB size limit and PDF-only filter
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      return cb(new Error('Only PDF files are allowed'))
    }
    cb(null, true)
  }
})

const handleResumeUpload = (req, res, next) => {
  upload.single('resume')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File is too large. Maximum size is 5MB.' })
      }
      return res.status(400).json({ error: err.message || 'Invalid file upload' })
    }
    if (err) {
      return res.status(400).json({ error: err.message || 'Only PDF files are allowed' })
    }
    next()
  })
}

router.post('/upload', handleResumeUpload, uploadResume)
router.post('/analyze', validateRequest({ query: emptyQuerySchema, body: emptyBodySchema }), analyzeResume)
router.get('/analysis', getAnalysis)

export default router
