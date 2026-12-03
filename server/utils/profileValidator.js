export class ProfileValidationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ProfileValidationError'
    this.status = 400
  }
}

const STRING_FIELDS = {
  fullName: 120,
  phone: 30,
  location: 120,
  targetCareer: 120,
  yearsOfExperience: 40,
  experience: 40,
  bio: 2000,
  about: 2000,
  pronouns: 40,
  skills: 2000,
  accomplishments: 1000
}

const STRING_ARRAY_FIELDS = ['openRoles', 'skillsList']
const SOCIAL_KEYS = ['website', 'linkedin', 'github', 'twitter']
const MAX_ARRAY_LENGTH = 50

const isPlainObject = (val) => val !== null && typeof val === 'object' && !Array.isArray(val)

const validateString = (val, fieldName, maxLength) => {
  if (typeof val !== 'string') {
    throw new ProfileValidationError(`${fieldName} must be a string`)
  }
  const trimmed = val.trim()
  if (trimmed.length > maxLength) {
    throw new ProfileValidationError(`${fieldName} exceeds maximum length of ${maxLength} characters`)
  }
  return trimmed
}

const validateOptionalString = (val, fieldName, maxLength) => {
  if (val === undefined || val === null) return ''
  return validateString(val, fieldName, maxLength)
}

const validateStringArray = (val, fieldName) => {
  if (!Array.isArray(val)) {
    throw new ProfileValidationError(`${fieldName} must be an array`)
  }
  if (val.length > MAX_ARRAY_LENGTH) {
    throw new ProfileValidationError(`${fieldName} cannot exceed ${MAX_ARRAY_LENGTH} items`)
  }
  return val
    .map((item, idx) => validateString(item, `${fieldName}[${idx}]`, 100))
    .filter(Boolean)
}

const validateHttpUrl = (val, fieldName) => {
  const str = validateOptionalString(val, fieldName, 500)
  if (!str) return ''
  try {
    const parsed = new URL(str)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Invalid protocol')
    }
    return str
  } catch {
    throw new ProfileValidationError(`${fieldName} must be a valid http(s) URL`)
  }
}

const validateExperiences = (val) => {
  if (!Array.isArray(val)) throw new ProfileValidationError('experiences must be an array')
  if (val.length > MAX_ARRAY_LENGTH) {
    throw new ProfileValidationError(`experiences cannot exceed ${MAX_ARRAY_LENGTH} items`)
  }
  return val.map((item, idx) => {
    if (!isPlainObject(item)) {
      throw new ProfileValidationError(`experiences[${idx}] must be an object`)
    }
    if (item.current !== undefined && typeof item.current !== 'boolean') {
      throw new ProfileValidationError(`experiences[${idx}].current must be a boolean`)
    }
    return {
      company: validateOptionalString(item.company, `experiences[${idx}].company`, 150),
      title: validateOptionalString(item.title, `experiences[${idx}].title`, 150),
      startDate: validateOptionalString(item.startDate, `experiences[${idx}].startDate`, 40),
      endDate: validateOptionalString(item.endDate, `experiences[${idx}].endDate`, 40),
      current: Boolean(item.current),
      description: validateOptionalString(item.description, `experiences[${idx}].description`, 2000)
    }
  })
}

const validateEducations = (val) => {
  if (!Array.isArray(val)) throw new ProfileValidationError('educations must be an array')
  if (val.length > MAX_ARRAY_LENGTH) {
    throw new ProfileValidationError(`educations cannot exceed ${MAX_ARRAY_LENGTH} items`)
  }
  return val.map((item, idx) => {
    if (!isPlainObject(item)) {
      throw new ProfileValidationError(`educations[${idx}] must be an object`)
    }
    const normalizeYear = (y, name) => {
      if (y === undefined || y === null) return ''
      if (typeof y === 'number') return String(y)
      return validateString(y, name, 20)
    }
    return {
      school: validateOptionalString(item.school, `educations[${idx}].school`, 200),
      degree: validateOptionalString(item.degree, `educations[${idx}].degree`, 150),
      field: validateOptionalString(item.field, `educations[${idx}].field`, 150),
      startYear: normalizeYear(item.startYear, `educations[${idx}].startYear`),
      endYear: normalizeYear(item.endYear, `educations[${idx}].endYear`)
    }
  })
}

const validateProjects = (val) => {
  if (!Array.isArray(val)) throw new ProfileValidationError('projects must be an array')
  if (val.length > MAX_ARRAY_LENGTH) {
    throw new ProfileValidationError(`projects cannot exceed ${MAX_ARRAY_LENGTH} items`)
  }
  return val.map((item, idx) => {
    if (!isPlainObject(item)) {
      throw new ProfileValidationError(`projects[${idx}] must be an object`)
    }
    return {
      title: validateOptionalString(item.title, `projects[${idx}].title`, 150),
      link: validateHttpUrl(item.link, `projects[${idx}].link`),
      startDate: validateOptionalString(item.startDate, `projects[${idx}].startDate`, 40),
      endDate: validateOptionalString(item.endDate, `projects[${idx}].endDate`, 40),
      description: validateOptionalString(item.description, `projects[${idx}].description`, 2000)
    }
  })
}

const validateSocial = (val) => {
  if (!isPlainObject(val)) {
    throw new ProfileValidationError('social must be an object')
  }
  const result = {}
  for (const key of SOCIAL_KEYS) {
    if (key in val) {
      result[key] = validateHttpUrl(val[key], `social.${key}`)
    }
  }
  return result
}

export const sanitizeProfilePayload = (body) => {
  if (!isPlainObject(body)) {
    throw new ProfileValidationError('Profile payload must be a JSON object')
  }

  const sanitized = {}

  for (const [field, maxLen] of Object.entries(STRING_FIELDS)) {
    if (field in body && body[field] !== undefined) {
      sanitized[field] = validateString(body[field], field, maxLen)
    }
  }

  for (const field of STRING_ARRAY_FIELDS) {
    if (field in body && body[field] !== undefined) {
      sanitized[field] = validateStringArray(body[field], field)
    }
  }

  if ('experiences' in body && body.experiences !== undefined) {
    sanitized.experiences = validateExperiences(body.experiences)
  }
  if ('educations' in body && body.educations !== undefined) {
    sanitized.educations = validateEducations(body.educations)
  }
  if ('projects' in body && body.projects !== undefined) {
    sanitized.projects = validateProjects(body.projects)
  }
  if ('social' in body && body.social !== undefined) {
    sanitized.social = validateSocial(body.social)
  }

  if (Object.keys(sanitized).length === 0) {
    throw new ProfileValidationError('No valid profile fields provided')
  }

  return sanitized
}
