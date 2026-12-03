import 'dotenv/config'
import './config/bootstrap.js'

import { readFileSync } from 'fs'
import { randomUUID } from 'crypto'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import pinoHttp from 'pino-http'
import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import logger from './utils/logger.js'
import authRoutes from './routes/authRoutes.js'
import profileRoutes from './routes/profileRoutes.js'
import resumeRoutes from './routes/resumeRoutes.js'
import quizRoutes from './routes/quizRoutes.js'
import roadmapRoutes from './routes/roadmapRoutes.js'
import progressRoutes from './routes/progressRoutes.js'
import jobRoutes from './routes/jobRoutes.js'
import jobFitRoutes from './routes/jobFitRoutes.js'
import recommendationRoutes from './routes/recommendationRoutes.js'
import { verifyToken } from './middlewares/authMiddleware.js'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

const app = express()
const PORT = process.env.PORT || 5000
const isProduction = process.env.NODE_ENV === 'production'

const rawOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map(o => o.trim()).filter(Boolean)
  : []

if (isProduction && rawOrigins.length === 0) {
  logger.error('CLIENT_URL must be set in production')
  process.exit(1)
}

const allowedOrigins = isProduction
  ? rawOrigins
  : Array.from(new Set([...rawOrigins, 'http://localhost:5173', 'http://localhost:3000']))

if (isProduction) {
  app.set('trust proxy', 1)
}

app.use(helmet())

app.use(pinoHttp({
  logger,
  genReqId: (req, res) => {
    const id = req.headers['x-request-id'] || randomUUID()
    res.setHeader('X-Request-Id', id)
    return id
  },
  customLogLevel: (req, res, err) => {
    if (res.statusCode >= 500 || err) return 'error'
    if (res.statusCode >= 400) return 'warn'
    return 'info'
  },
  serializers: {
    req: (req) => ({
      id: req.id,
      method: req.method,
      url: req.url
    }),
    res: (res) => ({
      statusCode: res.statusCode
    })
  }
}))

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true)
    }
    return callback(null, false)
  },
  credentials: true
}))

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
})

// One bucket per AI route, so a quiz reload cannot lock the user out of the roadmap.
// Failed requests (4xx/5xx) are not counted, and limits are relaxed outside production.
const makeAiLimiter = (limit, windowMs = 10 * 60 * 1000) => rateLimit({
  windowMs,
  limit: isProduction ? limit : limit * 5,
  skipFailedRequests: true,
  keyGenerator: (req) => req.user?.uid || ipKeyGenerator(req.ip),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => {
    const seconds = Number(res.getHeader('Retry-After')) || Math.ceil(windowMs / 1000)
    const minutes = Math.max(1, Math.ceil(seconds / 60))
    res.status(429).json({
      error: `You are going a little fast. Please wait about ${minutes} minute${minutes > 1 ? 's' : ''} and try again.`,
      retryAfterSeconds: seconds
    })
  }
})

app.use(globalLimiter)

// Middleware: Converts incoming request bodies into JSON format
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptimeSeconds: Math.floor(process.uptime()),
    version: pkg.version
  })
})

app.get('/api/version', (req, res) => {
  res.json({ version: pkg.version })
})

app.use('/api/auth', authRoutes)

const protectedPrefixes = [
  '/api/profile',
  '/api/resume',
  '/api/quiz',
  '/api/roadmap',
  '/api/progress',
  '/api/jobs',
  '/api/jobfit',
  '/api/recommendations'
]
app.use(protectedPrefixes, verifyToken)

app.use('/api/quiz/questions', makeAiLimiter(20))
app.use('/api/quiz/submit', makeAiLimiter(20))
app.use('/api/roadmap/generate', makeAiLimiter(8))
app.use('/api/progress/generate', makeAiLimiter(8))
app.use('/api/resume/analyze', makeAiLimiter(8))
app.use('/api/resume/upload', makeAiLimiter(8))
app.use('/api/jobfit/analyze', makeAiLimiter(10))

app.use('/api/profile', profileRoutes)
app.use('/api/resume', resumeRoutes)
app.use('/api/quiz', quizRoutes)
app.use('/api/roadmap', roadmapRoutes)
app.use('/api/progress', progressRoutes)
app.use('/api/jobs', jobRoutes)
app.use('/api/jobfit', jobFitRoutes)
app.use('/api/recommendations', recommendationRoutes)

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

app.use((err, req, res, next) => {
  logger.error({ reqId: req.id, err: err.message }, 'Unhandled server error')
  res.status(500).json({ error: 'Something went wrong!' })
})

app.listen(PORT, () => {
  logger.info({ port: PORT, version: pkg.version }, 'Mentora server started')
})
