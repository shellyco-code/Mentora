export const createVerifyToken = (authVerifier, log = null) => async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split('Bearer ')[1]

    if (!token) {
      return res.status(401).json({ error: 'No token provided' })
    }

    // Token Verification: Decoding the Firebase JWT (JSON Web Token) to identify the user
    const decodedToken = await authVerifier.verifyIdToken(token)
    // Request Attachment: Injecting the verified user object into the request for controllers to use
    req.user = decodedToken
    next()
  } catch (error) {
    log?.warn?.({ reqId: req.id, code: error?.code }, 'Token verification failed')
    res.status(401).json({ error: 'Invalid token' })
  }
}
