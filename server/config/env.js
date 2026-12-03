import 'dotenv/config'
import { existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import logger from '../utils/logger.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

export const validateEnv = () => {
  const missing = []

  if (!process.env.GROQ_API_KEY || !process.env.GROQ_API_KEY.trim()) {
    missing.push('GROQ_API_KEY')
  }

  const hasServiceAccountJson = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT?.trim())
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './serviceAccountKey.json'
  const fullServiceAccountPath = join(__dirname, '..', serviceAccountPath)
  const hasServiceAccountFile = existsSync(fullServiceAccountPath)

  if (!hasServiceAccountJson && !hasServiceAccountFile) {
    missing.push('FIREBASE_SERVICE_ACCOUNT (or a valid FIREBASE_SERVICE_ACCOUNT_PATH / server/serviceAccountKey.json)')
  }

  if (missing.length > 0) {
    logger.error({ missing }, 'Missing required environment configuration')
    process.exit(1)
  }
}
