const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const matchesSkillInText = (lowerText, skill) => {
  const token = skill.toLowerCase().trim()
  if (!token) return false
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegex(token)}([^a-z0-9]|$)`)
  return pattern.test(lowerText)
}

export const extractUserSkills = (userData) => {
  if (!userData || typeof userData !== 'object') return []

  const raw = []
  if (Array.isArray(userData.skillsList)) {
    raw.push(...userData.skillsList)
  }
  if (typeof userData.skills === 'string' && userData.skills.trim()) {
    raw.push(...userData.skills.split(','))
  }
  if (Array.isArray(userData.resumeAnalysis?.skills)) {
    raw.push(...userData.resumeAnalysis.skills)
  }

  const seen = new Set()
  const unique = []
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      unique.push(trimmed)
    }
  }
  return unique
}

export const computeJobMatchScore = (userSkills, jobTitle, jobDescription, jobSkills = []) => {
  const skills = Array.isArray(userSkills) ? userSkills.filter(s => typeof s === 'string' && s.trim()) : []
  if (skills.length === 0) {
    return { matchScore: 50, matchedSkills: [] }
  }

  const combinedText = [
    typeof jobTitle === 'string' ? jobTitle : '',
    typeof jobDescription === 'string' ? jobDescription : '',
    ...(Array.isArray(jobSkills) ? jobSkills.filter(s => typeof s === 'string') : [])
  ]
    .join(' ')
    .toLowerCase()

  const matchedSkills = skills.filter(skill => matchesSkillInText(combinedText, skill))
  const overlapRatio = matchedSkills.length / skills.length
  const matchScore = Math.min(98, Math.round(45 + overlapRatio * 45 + Math.min(matchedSkills.length, 4) * 2))

  return { matchScore, matchedSkills }
}

export const formatSalaryRange = (min, max) => {
  if (
    typeof min === 'number' &&
    typeof max === 'number' &&
    Number.isFinite(min) &&
    Number.isFinite(max) &&
    min > 0 &&
    max >= min
  ) {
    const formatter = new Intl.NumberFormat('en-IN')
    return `₹${formatter.format(Math.round(min))} - ₹${formatter.format(Math.round(max))}`
  }
  return 'Not disclosed'
}

export const mapAdzunaJob = (job, userSkills) => {
  const title = (typeof job?.title === 'string' ? job.title : 'Untitled Role')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .trim() || 'Untitled Role'
  const company = job?.company?.display_name || 'Unknown company'
  const location = job?.location?.display_name || 'Location not specified'
  const type = job?.contract_type || 'Full-time'
  const salary = formatSalaryRange(job?.salary_min, job?.salary_max)
  const rawDescription = (typeof job?.description === 'string' ? job.description : '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .trim()
  const description = rawDescription
    ? (rawDescription.length > 200 ? `${rawDescription.slice(0, 200)}...` : rawDescription)
    : 'No description provided.'

  const { matchScore, matchedSkills } = computeJobMatchScore(userSkills, title, rawDescription)
  const skills = matchedSkills.length > 0
    ? matchedSkills
    : (job?.category?.label ? [job.category.label] : [])

  const link = job?.redirect_url || `https://www.google.com/search?q=${encodeURIComponent(`${title} ${company} job`)}`

  return {
    title,
    company,
    location,
    type,
    salary,
    description,
    skills,
    matchedSkills,
    matchScore,
    link
  }
}
