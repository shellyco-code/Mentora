const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Canonical skill/role dictionary paired with common aliases.
// Used for deterministic extraction and cross-matching between job descriptions, profile skills, and resume text.
const SKILL_CATALOG = [
  { name: 'JavaScript', aliases: ['javascript', 'js', 'ecmascript', 'es6'] },
  { name: 'TypeScript', aliases: ['typescript', 'ts'] },
  { name: 'React', aliases: ['react', 'react.js', 'reactjs'] },
  { name: 'Next.js', aliases: ['next.js', 'nextjs'] },
  { name: 'Vue.js', aliases: ['vue', 'vue.js', 'vuejs'] },
  { name: 'Angular', aliases: ['angular', 'angularjs'] },
  { name: 'HTML', aliases: ['html', 'html5'] },
  { name: 'CSS', aliases: ['css', 'css3'] },
  { name: 'Tailwind CSS', aliases: ['tailwind', 'tailwindcss', 'tailwind css'] },
  { name: 'Node.js', aliases: ['node.js', 'nodejs', 'node'] },
  { name: 'Express', aliases: ['express', 'express.js', 'expressjs'] },
  { name: 'Python', aliases: ['python', 'py'] },
  { name: 'Django', aliases: ['django'] },
  { name: 'FastAPI', aliases: ['fastapi'] },
  { name: 'Flask', aliases: ['flask'] },
  { name: 'Java', aliases: ['java'] },
  { name: 'Spring Boot', aliases: ['spring boot', 'springboot'] },
  { name: 'Go', aliases: ['golang', 'go'] },
  { name: 'Rust', aliases: ['rust'] },
  { name: 'C#', aliases: ['c#', 'csharp', '.net', 'dotnet'] },
  { name: 'C++', aliases: ['c++', 'cpp'] },
  { name: 'SQL', aliases: ['sql'] },
  { name: 'PostgreSQL', aliases: ['postgresql', 'postgres', 'psql'] },
  { name: 'MySQL', aliases: ['mysql'] },
  { name: 'MongoDB', aliases: ['mongodb', 'mongo'] },
  { name: 'Redis', aliases: ['redis'] },
  { name: 'Firebase', aliases: ['firebase', 'firestore'] },
  { name: 'GraphQL', aliases: ['graphql'] },
  { name: 'REST APIs', aliases: ['rest api', 'rest apis', 'restful', 'rest'] },
  { name: 'Docker', aliases: ['docker', 'containers', 'containerization'] },
  { name: 'Kubernetes', aliases: ['kubernetes', 'k8s'] },
  { name: 'AWS', aliases: ['aws', 'amazon web services'] },
  { name: 'Google Cloud', aliases: ['gcp', 'google cloud', 'google cloud platform'] },
  { name: 'Azure', aliases: ['azure', 'microsoft azure'] },
  { name: 'Terraform', aliases: ['terraform'] },
  { name: 'Linux', aliases: ['linux', 'bash', 'shell scripting'] },
  { name: 'Git', aliases: ['git', 'github', 'gitlab'] },
  { name: 'CI/CD', aliases: ['ci/cd', 'cicd', 'continuous integration', 'github actions'] },
  { name: 'Automated Testing', aliases: ['automated testing', 'unit testing', 'integration testing', 'jest', 'vitest', 'cypress', 'playwright', 'pytest'] },
  { name: 'System Design', aliases: ['system design', 'distributed systems', 'scalability', 'microservices'] },
  { name: 'Security', aliases: ['web security', 'oauth', 'oauth2', 'jwt', 'authentication', 'authorization', 'rbac'] },
  { name: 'Accessibility', aliases: ['accessibility', 'a11y', 'wcag'] },
  { name: 'Performance Optimization', aliases: ['performance optimization', 'web performance', 'caching', 'core web vitals'] },
  { name: 'Machine Learning', aliases: ['machine learning', 'ml', 'deep learning', 'scikit-learn', 'pytorch', 'tensorflow'] },
  { name: 'Data Analysis', aliases: ['data analysis', 'data analytics', 'pandas', 'numpy', 'tableau', 'power bi'] },
  { name: 'Agile / Scrum', aliases: ['agile', 'scrum', 'kanban'] },
  { name: 'Problem Solving', aliases: ['data structures', 'algorithms', 'problem solving'] },
  { name: 'Technical Communication', aliases: ['cross-functional', 'code review', 'code reviews', 'technical writing', 'mentoring', 'stakeholder management'] },
  { name: 'Figma', aliases: ['figma', 'ui/ux', 'wireframing', 'design systems'] },
  { name: 'Product Analytics', aliases: ['a/b testing', 'product analytics', 'telemetry', 'observability', 'monitoring'] }
]

const ALIAS_TO_CANONICAL = new Map()
for (const entry of SKILL_CATALOG) {
  ALIAS_TO_CANONICAL.set(entry.name.toLowerCase(), entry.name)
  for (const alias of entry.aliases) {
    ALIAS_TO_CANONICAL.set(alias.toLowerCase(), entry.name)
  }
}

const countEntryOccurrences = (lowerText, aliases) => {
  const sorted = [...aliases].sort((a, b) => b.length - a.length)
  const alternation = sorted.map(alias => escapeRegex(alias.toLowerCase())).join('|')
  const pattern = new RegExp(`(?:^|[^a-z0-9])(?:${alternation})(?=$|[^a-z0-9])`, 'g')
  let count = 0
  while (pattern.exec(lowerText) !== null) {
    count += 1
  }
  return count
}

export const stripControlChars = (value) => {
  if (typeof value !== 'string') return ''
  // Keep tab (\t), LF (\n), CR (\r); strip other ASCII control characters.
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
}

export const sanitizeJobFitInput = (body = {}) => {
  const rawDescription = stripControlChars(body.jobDescription).trim()
  const rawTitle = stripControlChars(body.jobTitle).trim()
  const rawCompany = stripControlChars(body.company).trim()

  if (!rawDescription) {
    return { error: 'Job description is required.' }
  }
  if (rawDescription.length < 200) {
    return { error: 'Job description must be at least 200 characters so we can extract meaningful requirements.' }
  }
  if (rawDescription.length > 8000) {
    return { error: 'Job description must be 8,000 characters or fewer.' }
  }
  if (rawTitle.length > 120) {
    return { error: 'Job title must be 120 characters or fewer.' }
  }
  if (rawCompany.length > 120) {
    return { error: 'Company name must be 120 characters or fewer.' }
  }

  return {
    jobDescription: rawDescription,
    jobTitle: rawTitle,
    company: rawCompany
  }
}

export const normalizeSkillName = (raw) => {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const mapped = ALIAS_TO_CANONICAL.get(trimmed.toLowerCase())
  return mapped || trimmed
}

export const extractJobKeywords = (jobDescription) => {
  if (typeof jobDescription !== 'string' || !jobDescription.trim()) {
    return []
  }

  const lowerText = jobDescription.toLowerCase()
  const extracted = []

  for (const entry of SKILL_CATALOG) {
    const totalCount = countEntryOccurrences(lowerText, entry.aliases)
    if (totalCount > 0) {
      // Cap frequency weight per skill at 3 so repeated mentions boost priority without distorting the 0-100 score.
      const weight = Math.min(3, totalCount)
      extracted.push({ name: entry.name, count: totalCount, weight })
    }
  }

  extracted.sort((a, b) => {
    if (b.weight !== a.weight) return b.weight - a.weight
    if (b.count !== a.count) return b.count - a.count
    return a.name.localeCompare(b.name)
  })

  return extracted
}

/**
 * Computes deterministic job fit between a job description and the user's actual skills + resume text.
 *
 * Scoring formula:
 * Each recognized skill/requirement in the job description receives weight = min(3, frequency).
 * matchScore = round((sum of matched keyword weights / sum of all extracted keyword weights) * 100), clamped to 0..100.
 * If zero catalog keywords appear in the job description, matchScore is 0 rather than a guessed score.
 */
export const computeDeterministicJobFit = (jobDescription, userSkills = [], resumeText = '') => {
  const jdKeywords = extractJobKeywords(jobDescription)
  const normalizedResume = typeof resumeText === 'string' ? resumeText.slice(0, 12000).toLowerCase() : ''

  const normalizedUserSkills = new Set()
  for (const skill of Array.isArray(userSkills) ? userSkills : []) {
    const canonical = normalizeSkillName(skill)
    if (canonical) normalizedUserSkills.add(canonical.toLowerCase())
  }

  const matched = []
  const missing = []
  let totalWeight = 0
  let matchedWeight = 0

  for (const kw of jdKeywords) {
    totalWeight += kw.weight
    const entry = SKILL_CATALOG.find(item => item.name === kw.name)
    const inUserSkills = normalizedUserSkills.has(kw.name.toLowerCase())
    const inResumeText = Boolean(
      normalizedResume &&
      entry &&
      countEntryOccurrences(normalizedResume, entry.aliases) > 0
    )

    if (inUserSkills || inResumeText) {
      matchedWeight += kw.weight
      matched.push(kw)
    } else {
      missing.push(kw)
    }
  }

  const rawScore = totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0
  const matchScore = Math.max(0, Math.min(100, rawScore))

  return {
    matchScore,
    matchedKeywords: matched.map(item => item.name),
    missingKeywords: missing.map(item => item.name),
    scoreBreakdown: {
      formula: 'round((matchedWeight / totalWeight) * 100), weight = min(3, mention count in job description)',
      matchedWeight,
      totalWeight,
      matchedCount: matched.length,
      totalKeywords: jdKeywords.length,
      matchScore
    }
  }
}
