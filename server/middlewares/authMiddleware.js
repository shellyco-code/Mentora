import { auth } from '../config/firebaseConfig.js'
import logger from '../utils/logger.js'
import { createVerifyToken } from './verifyTokenFactory.js'

export const verifyToken = createVerifyToken(auth, logger)
