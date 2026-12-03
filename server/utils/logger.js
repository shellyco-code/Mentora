import pino from 'pino'

const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      '*.token',
      '*.idToken',
      '*.resumeText',
      '*.jobDescription'
    ],
    remove: true
  },
  base: { service: 'mentora-api' }
})

export default logger
