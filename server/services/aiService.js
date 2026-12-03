import 'dotenv/config'
import OpenAI from 'openai'
import { parseJSON } from '../utils/jsonHelpers.js'
import { validateQuizQuestions } from '../utils/quizHelpers.js'
import logger from '../utils/logger.js'

let groqClient = null
const getGroqClient = () => {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is missing from environment variables')
  }
  if (!groqClient) {
    groqClient = new OpenAI({
      apiKey,
      baseURL: 'https://api.groq.com/openai/v1'
    })
  }
  return groqClient
}

const RETRY_DELAYS_MS = [500, 1500]
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

// AI Service: Central class for orchestrating calls to Groq AI (Llama 3.3 70B)
class AIService {
  async withRetry(fn, { retries = 3, delays = RETRY_DELAYS_MS } = {}) {
    let lastError = null
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        return await fn()
      } catch (err) {
        lastError = err
        if (err?.status === 401 || attempt === retries) {
          throw err
        }
        const waitMs = delays[attempt - 1] ?? delays[delays.length - 1]
        await sleep(waitMs)
      }
    }
    throw lastError
  }

  // chat: Low-level utility to send a prompt and abort cleanly on timeout
  async chat(prompt, { json = false, temperature = 0.4, maxTokens = 4096, timeoutMs = 30000 } = {}) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const result = await getGroqClient().chat.completions.create(
        {
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          temperature,
          max_tokens: maxTokens,
          ...(json ? { response_format: { type: 'json_object' } } : {})
        },
        { signal: controller.signal, timeout: timeoutMs }
      )
      return result.choices[0]?.message?.content || ''
    } catch (err) {
      if (err?.name === 'AbortError' || controller.signal.aborted) {
        throw new Error(`Groq AI request timed out after ${timeoutMs}ms`)
      }
      logger.warn({ err: err?.message, status: err?.status }, 'Groq AI error')
      throw err
    } finally {
      clearTimeout(timer)
    }
  }

  async analyzeResume(resumeText, profile) {
    const prompt = `
You are an expert career coach. Analyze this resume and provide insights in valid json.

Resume Content:
${String(resumeText || '').slice(0, 12000)}

User Profile:
- Target Career: ${profile.targetCareer}
- Current Skills: ${profile.skills}
- Experience: ${profile.experience || profile.yearsOfExperience || 'Not specified'}

Provide a json object with:
1. summary: Brief overview string of the resume
2. skills: Array of identified technical skill strings
3. skillLevels: Array of objects for identified skills with estimated proficiency from resume evidence: [{"skill":"JavaScript","level":80}] (level integer 0-100)
4. skillGaps: Array of missing skill strings for target career
5. gapSeverity: Array of objects for missing skills with importance for target career: [{"skill":"Docker","importance":4}] (importance integer 1-5, 5 is most critical)
6. recommendations: Array of actionable recommendation strings

Format as valid json only.
`
    return this.withRetry(async () => {
      const text = await this.chat(prompt, { json: true, temperature: 0.3 })
      const parsed = this.parseJSON(text)

      if (!parsed || typeof parsed !== 'object') {
        throw new Error('AI returned invalid resume analysis object')
      }

      const summary = typeof (parsed.summary || parsed.overview) === 'string'
        ? (parsed.summary || parsed.overview).trim()
        : ''
      if (!summary) {
        throw new Error('AI resume analysis missing summary')
      }

      const skillLevels = Array.isArray(parsed.skillLevels)
        ? parsed.skillLevels
            .filter(item => item && typeof item.skill === 'string' && item.skill.trim())
            .map(item => ({
              skill: item.skill.trim(),
              level: Math.max(0, Math.min(100, Math.round(Number(item.level) || 0)))
            }))
        : []

      const rawGapSeverity = Array.isArray(parsed.gapSeverity) ? parsed.gapSeverity : parsed.gap_severity
      const gapSeverity = Array.isArray(rawGapSeverity)
        ? rawGapSeverity
            .filter(item => item && typeof item.skill === 'string' && item.skill.trim())
            .map(item => ({
              skill: item.skill.trim(),
              importance: Math.max(1, Math.min(5, Math.round(Number(item.importance) || 3)))
            }))
        : []

      const rawSkills = Array.isArray(parsed.skills) ? parsed.skills.filter(s => typeof s === 'string' && s.trim()).map(s => s.trim()) : []
      const skills = rawSkills.length > 0 ? rawSkills : skillLevels.map(s => s.skill)

      const rawGaps = Array.isArray(parsed.skillGaps) ? parsed.skillGaps : parsed.skill_gaps
      const cleanGaps = Array.isArray(rawGaps) ? rawGaps.filter(s => typeof s === 'string' && s.trim()).map(s => s.trim()) : []
      const skillGaps = cleanGaps.length > 0 ? cleanGaps : gapSeverity.map(g => g.skill)

      const recommendations = Array.isArray(parsed.recommendations) ? parsed.recommendations.filter(r => typeof r === 'string' && r.trim()) : []

      return { summary, skills, skillLevels, skillGaps, gapSeverity, recommendations }
    })
  }

  async generateQuizQuestions(career, difficulty = 'intermediate', completedTasks = []) {
    const seed = Math.floor(Math.random() * 1000000)

    let contextStr = `Context Seed: ${seed}`
    if (completedTasks && completedTasks.length > 0) {
      contextStr += `\n    The user has recently completed studying the following topics/tasks: ${completedTasks.join(', ')}. 
    CRITICAL INSTRUCTION: You MUST heavily prioritize generating questions that specifically test their knowledge on these recently completed tasks to verify they actually learned the material.`
    }

    const prompt = `Generate 10 unique technical quiz questions for a ${career} position at ${difficulty} level.
    
    ${contextStr}
    
    Return ONLY a valid json object with this shape:
    {"questions":[{"id":"q1","question":"Question text here","options":["Option A","Option B","Option C","Option D"],"correctAnswer":"Option A","topic":"Topic name"}]}
    
    Rules:
    - Exactly 10 questions
    - Each question has exactly 4 options
    - correctAnswer must exactly match one of the options
    - Focus on diverse, real-world practical scenarios (avoid generic definitions)
    - Ensure questions are unique and varied. Do not repeat common basic questions.
    - Return ONLY json, nothing else`

    return this.withRetry(async () => {
      const text = await this.chat(prompt, { json: true, temperature: 0.7 })
      const parsed = this.parseJSON(text)
      const normalized = this.normalizeQuizResponse(parsed)
      const validated = validateQuizQuestions(normalized?.questions)
      return { questions: validated }
    })
  }

  normalizeQuizResponse(parsed) {
    if (parsed?.questions && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
      return parsed
    }

    const altKeys = ['quiz', 'quizQuestions', 'quiz_questions', 'data', 'items', 'results']
    for (const key of altKeys) {
      if (parsed?.[key] && Array.isArray(parsed[key]) && parsed[key].length > 0) {
        return { questions: parsed[key] }
      }
    }

    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.question) {
      return { questions: parsed }
    }

    const values = Object.values(parsed || {})
    if (values.length >= 5 && values.every(v => v && typeof v === 'object' && (v.question || v.text))) {
      const questions = values.map((v, i) => ({
        id: v.id || `q${i + 1}`,
        question: v.question || v.text,
        options: v.options || v.choices || [],
        correctAnswer: v.correctAnswer || v.correct_answer || v.answer || '',
        topic: v.topic || v.category || ''
      }))
      return { questions }
    }

    for (const key of Object.keys(parsed || {})) {
      const val = parsed[key]
      if (Array.isArray(val) && val.length > 0 && val[0]?.question) {
        return { questions: val }
      }
    }

    return parsed
  }

  async evaluateQuizResults(stats) {
    const prompt = `
Generate concise, actionable learning feedback in valid json based on these quiz statistics.

Quiz Stats:
${JSON.stringify(stats)}

Provide a json object with:
1. strengths: Array of 1-4 concise strings highlighting strong topics
2. weaknesses: Array of 1-4 concise strings highlighting topics that need work (if score is 100%, note there were no weak areas)
3. recommendations: Array of 2-4 specific, actionable study recommendations

Format as valid json only.
`
    return this.withRetry(async () => {
      const text = await this.chat(prompt, { json: true, temperature: 0.4 })
      const parsed = this.parseJSON(text)
      return this.normalizeEvaluationResponse(parsed)
    }, { retries: 2 })
  }

  normalizeEvaluationResponse(parsed) {
    const source = parsed?.results || parsed || {}
    const strengths = Array.isArray(source.strengths) ? source.strengths.filter(s => typeof s === 'string' && s.trim()) : []
    const weaknesses = Array.isArray(source.weaknesses) ? source.weaknesses.filter(w => typeof w === 'string' && w.trim()) : []
    const recommendations = Array.isArray(source.recommendations) ? source.recommendations.filter(r => typeof r === 'string' && r.trim()) : []

    if (strengths.length === 0 || weaknesses.length === 0 || recommendations.length === 0) {
      throw new Error('AI returned incomplete evaluation feedback')
    }

    return { strengths, weaknesses, recommendations }
  }

  async generateRoadmap(profile, quizResults, skillGaps = []) {
    const prompt = `Create a 6-month career roadmap in valid json for a ${profile.targetCareer || 'Software Developer'}.
Skills: ${profile.skills || 'beginner'}, Experience: ${profile.experience || profile.yearsOfExperience || 'fresher'}, Quiz Score: ${quizResults?.score ?? 'not taken'}.

CRITICAL INSTRUCTION: The user has the following explicitly identified SKILL GAPS: ${skillGaps.length > 0 ? skillGaps.join(', ') : 'General Concepts'}. 
You MUST heavily design this roadmap to aggressively target and close these exact skill gaps. The phases and tasks must directly address these deficiencies.

Return ONLY valid json in this shape:
{"title":"Roadmap title","description":"Overview","phases":[{"title":"Phase name","duration":"Month 1-2","tasks":[{"title":"Task name","description":"What to do","resources":[{"name":"freeCodeCamp - HTML Basics","url":"https://www.freecodecamp.org/learn/responsive-web-design/"}]}]}]}

Rules:
- 4 to 6 phases
- 3 to 5 tasks per phase
- Each task MUST have 1 to 3 resources
- Each resource MUST be a JSON object with "name" (human readable label) and "url" (real working URL)
- Use REAL URLs from these platforms: freeCodeCamp (freecodecamp.org), MDN Web Docs (developer.mozilla.org), YouTube tutorials (youtube.com), W3Schools (w3schools.com), JavaScript.info (javascript.info), React docs (react.dev), Node.js docs (nodejs.org), MongoDB University (learn.mongodb.com), Codecademy (codecademy.com), GeeksforGeeks (geeksforgeeks.org)
- Return ONLY the json object, nothing else`

    return this.withRetry(async () => {
      const text = await this.chat(prompt, { json: true, temperature: 0.4 })
      const parsed = this.parseJSON(text)
      const normalized = this.normalizeRoadmapResponse(parsed)

      if (
        !normalized ||
        !Array.isArray(normalized.phases) ||
        normalized.phases.length === 0 ||
        normalized.phases.some(p => !p?.title || !Array.isArray(p.tasks) || p.tasks.length === 0 || p.tasks.some(t => !t?.title))
      ) {
        throw new Error('AI returned invalid roadmap structure (expected phases[].tasks[])')
      }

      normalized.phases = normalized.phases.map(phase => ({
        ...phase,
        tasks: phase.tasks.map(task => ({
          ...task,
          completed: Boolean(task.completed)
        }))
      }))

      return normalized
    })
  }

  async generateDailyTasks(profile, quizResults, roadmap, skillGaps = []) {
    let roadmapContext = ''
    if (roadmap && Array.isArray(roadmap.phases)) {
      roadmapContext = `\nCurrent Roadmap Context: ${JSON.stringify(roadmap.phases.map(p => ({ title: p.title, tasks: (p.tasks || []).map(t => t.title) })))}`
    }

    const prompt = `Generate 7 personalized daily learning tasks in valid json for a ${profile.targetCareer || 'Software Developer'} learner.
Skills: ${profile.skills || 'beginner'}, Experience: ${profile.experience || profile.yearsOfExperience || 'fresher'}, Quiz Score: ${quizResults?.score ?? 'not taken'}.
Identified Skill Gaps: ${skillGaps.length > 0 ? skillGaps.join(', ') : 'General Concepts'}.
${roadmapContext}

CRITICAL INSTRUCTION: These daily tasks MUST be directly extracted from the "Identified Skill Gaps" and the "Current Roadmap Context" if provided. Break those larger roadmap goals down into actionable, bite-sized daily tasks.

Return ONLY valid json in this shape:
{"tasks":[{"id":"t1","title":"Task title","description":"What to do","type":"Learning","duration":"45 min","priority":"high","completed":false}]}

Rules:
- Exactly 7 tasks
- type must be one of: Learning, Practice, Project, Reading
- priority must be one of: high, medium, low
- Return ONLY the json object, nothing else`

    return this.withRetry(async () => {
      const text = await this.chat(prompt, { json: true, temperature: 0.4 })
      const parsed = this.parseJSON(text)
      const normalized = this.normalizeTasksResponse(parsed)

      if (
        !normalized ||
        !Array.isArray(normalized.tasks) ||
        normalized.tasks.length === 0 ||
        normalized.tasks.some(t => !t?.title)
      ) {
        throw new Error('AI returned invalid tasks structure (expected tasks[])')
      }

      return normalized
    })
  }

  normalizeTasksResponse(parsed) {
    if (parsed?.tasks && Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
      return parsed
    }

    const altKeys = ['dailyTasks', 'daily_tasks', 'data', 'items', 'results', 'todo', 'assignments']
    for (const key of altKeys) {
      if (parsed?.[key] && Array.isArray(parsed[key]) && parsed[key].length > 0) {
        return { tasks: parsed[key] }
      }
    }

    if (Array.isArray(parsed) && parsed.length > 0 && (parsed[0]?.title || parsed[0]?.description)) {
      return { tasks: parsed.map((t, i) => ({ id: t.id || `t${i + 1}`, completed: false, ...t })) }
    }

    const values = Object.values(parsed || {})
    if (values.length >= 3 && values.every(v => v && typeof v === 'object' && (v.title || v.description))) {
      return { tasks: values.map((t, i) => ({ id: t.id || `t${i + 1}`, completed: false, ...t })) }
    }

    for (const key of Object.keys(parsed || {})) {
      const val = parsed[key]
      if (Array.isArray(val) && val.length > 0 && (val[0]?.title || val[0]?.description)) {
        return { tasks: val }
      }
    }

    return parsed
  }

  normalizeRoadmapResponse(parsed) {
    if (parsed?.phases && Array.isArray(parsed.phases) && parsed.phases.length > 0) {
      return parsed
    }

    const altKeys = ['roadmap', 'plan', 'milestones', 'steps', 'data', 'items']
    for (const key of altKeys) {
      if (parsed?.[key] && Array.isArray(parsed[key]) && parsed[key].length > 0) {
        return { ...parsed, phases: parsed[key] }
      }
    }

    if (Array.isArray(parsed) && parsed.length > 0 && (parsed[0]?.title || parsed[0]?.duration)) {
      return { title: 'Your Career Roadmap', description: 'Personalized learning path', phases: parsed }
    }

    return parsed
  }

  async generateJobRecommendations(profile, skills) {
    const prompt = `
Recommend job opportunities in valid json for:
- Target Career: ${profile.targetCareer}
- Skills: ${skills.join(', ')}
- Experience: ${profile.experience || profile.yearsOfExperience || 'Not specified'}

Generate a json object with realistic job listings:
{
  "jobs": [
    {
      "title": "Job title",
      "company": "Company name",
      "location": "Location",
      "type": "Full-time/Remote",
      "salary": "Salary range",
      "description": "Job description",
      "skills": ["Required skills"],
      "link": "https://www.linkedin.com/jobs/search/?keywords=JobTitle"
    }
  ]
}

Create 5-8 relevant job listings. Format as valid json only.
`
    return this.withRetry(async () => {
      const text = await this.chat(prompt, { json: true, temperature: 0.4 })
      const parsed = this.parseJSON(text)
      if (!parsed || !Array.isArray(parsed.jobs) || parsed.jobs.length === 0 || parsed.jobs.some(j => !j?.title)) {
        throw new Error('AI returned invalid job recommendations structure (expected jobs[])')
      }
      return parsed
    })
  }

  async analyzeJobFit({ jobDescription, jobTitle, company, resumeText, skills, targetCareer, deterministic }) {
    const missingTop = Array.isArray(deterministic?.missingKeywords)
      ? deterministic.missingKeywords.slice(0, 8)
      : []
    const matchedTop = Array.isArray(deterministic?.matchedKeywords)
      ? deterministic.matchedKeywords.slice(0, 12)
      : []

    const prompt = `
You are an honest, grounded career coach evaluating how a candidate's existing resume fits a job description.
CRITICAL RULES:
- Base everything strictly on the candidate's actual resume text and listed skills below.
- NEVER invent experience, employers, projects, metrics, percentages, numbers, or tools that the candidate does not already have.
- In bulletSuggestions, show the user how to rephrase, clarify, or surface their EXISTING experience to address the job requirements. If a requirement is missing from their resume, address it in learningPlan instead of pretending they have it.

Target job:
- Title: ${jobTitle || 'Not specified'}
- Company: ${company || 'Not specified'}
- Description:
${String(jobDescription || '').slice(0, 8000)}

Candidate data:
- Target career: ${targetCareer || 'Not specified'}
- Listed skills: ${(skills || []).join(', ') || 'None listed'}
- Resume text:
${String(resumeText || '').slice(0, 12000) || 'No resume text provided; rely strictly on listed skills.'}

Deterministic overlap already calculated:
- Match score: ${deterministic?.matchScore ?? 0}/100
- Matched keywords: ${matchedTop.join(', ') || 'None'}
- Top missing keywords: ${missingTop.join(', ') || 'None'}

Return valid JSON only with this exact shape:
{
  "summary": "2-3 honest sentences summarizing fit based on real overlap and key gaps.",
  "strengths": ["3 to 5 specific grounded strengths from their resume/skills"],
  "bulletSuggestions": [
    {
      "focus": "Short requirement name from the job",
      "suggestion": "Concrete advice on rephrasing or highlighting EXISTING resume experience (no fabricated metrics or unowned tools)."
    }
  ],
  "learningPlan": [
    {
      "skill": "Top missing keyword from missingKeywords",
      "why": "One sentence explaining why this matters for the role",
      "firstStep": "One concrete, beginner-friendly first action to start learning it"
    }
  ]
}
Keep bulletSuggestions to 3-5 items and learningPlan to at most 4 items. Format as valid JSON only.
`

    return this.withRetry(async () => {
      const text = await this.chat(prompt, { json: true, temperature: 0.3, timeoutMs: 30000 })
      const parsed = this.parseJSON(text)

      if (!parsed || typeof parsed !== 'object') {
        throw new Error('AI returned invalid job fit object')
      }

      const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : ''
      if (!summary) {
        throw new Error('AI job fit response missing summary')
      }

      const strengths = Array.isArray(parsed.strengths)
        ? parsed.strengths
            .filter(item => typeof item === 'string' && item.trim())
            .map(item => item.trim())
            .slice(0, 5)
        : []

      const bulletSuggestions = Array.isArray(parsed.bulletSuggestions)
        ? parsed.bulletSuggestions
            .filter(item => item && typeof item.suggestion === 'string' && item.suggestion.trim())
            .map(item => ({
              focus: typeof item.focus === 'string' && item.focus.trim() ? item.focus.trim() : 'Resume focus',
              suggestion: item.suggestion.trim()
            }))
            .slice(0, 5)
        : []

      const learningPlan = Array.isArray(parsed.learningPlan)
        ? parsed.learningPlan
            .filter(item => item && typeof item.skill === 'string' && item.skill.trim())
            .map(item => ({
              skill: item.skill.trim(),
              why: typeof item.why === 'string' ? item.why.trim() : '',
              firstStep: typeof item.firstStep === 'string' ? item.firstStep.trim() : ''
            }))
            .slice(0, 4)
        : []

      return {
        summary,
        strengths,
        bulletSuggestions,
        learningPlan
      }
    })
  }

  parseJSON(text) {
    return parseJSON(text)
  }
}

export default new AIService()
