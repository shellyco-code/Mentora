const formatZodIssues = (issues = []) =>
  issues.map(issue => ({
    field: issue.path.length > 0 ? issue.path.join('.') : 'request',
    message: issue.message
  }))

export const validateRequest = ({ body, query } = {}) => (req, res, next) => {
  if (query) {
    const parsedQuery = query.safeParse(req.query || {})
    if (!parsedQuery.success) {
      const details = formatZodIssues(parsedQuery.error.issues)
      return res.status(400).json({
        error: details[0]?.message || 'Invalid query parameters.',
        details
      })
    }
    req.query = parsedQuery.data
  }

  if (body) {
    const parsedBody = body.safeParse(req.body ?? {})
    if (!parsedBody.success) {
      const details = formatZodIssues(parsedBody.error.issues)
      return res.status(400).json({
        error: details[0]?.message || 'Invalid request payload.',
        details
      })
    }
    req.body = parsedBody.data
  }

  return next()
}
