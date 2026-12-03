import { useState, useEffect } from 'react'
import { FileText, CheckCircle2, Check } from 'lucide-react'
import { Card, Badge, ProgressBar } from '../ui'

const ResumeStepMock = ({ active, reducedMotion }) => {
  const [parsed, setParsed] = useState(reducedMotion)

  useEffect(() => {
    if (reducedMotion || parsed) return
    if (!active) return
    const timer = setTimeout(() => setParsed(true), 220)
    return () => clearTimeout(timer)
  }, [active, reducedMotion, parsed])

  const parsedSkills = ['Python', 'React', 'SQL', 'Node.js', 'TypeScript']

  return (
    <Card className="space-y-4">
      <div className="p-4 rounded-lg border border-dashed border-line bg-canvas flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-surface border border-line flex items-center justify-center text-accent flex-shrink-0">
            <FileText className="w-4 h-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink truncate">aarav_resume.pdf</p>
            <p className="text-xs text-muted">2 pages · 412 KB</p>
          </div>
        </div>
        <Badge variant={parsed ? 'success' : 'neutral'}>
          {parsed ? 'Parsed' : 'Ready'}
        </Badge>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-ink">Extracted skills</span>
          <span className="text-muted">{parsed ? '5 skills found' : 'Waiting for upload'}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {parsedSkills.map((skill, idx) => (
            <div
              key={skill}
              className="transition-all duration-200 ease-out"
              style={{
                opacity: parsed ? 1 : 0.35,
                transform: parsed ? 'translateY(0)' : 'translateY(4px)',
                transitionDelay: reducedMotion ? '0ms' : `${idx * 55}ms`
              }}
            >
              <Badge variant={parsed ? 'accent' : 'neutral'}>{skill}</Badge>
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}

const SkillGapStepMock = ({ active, reducedMotion }) => {
  const [filled, setFilled] = useState(reducedMotion)

  useEffect(() => {
    if (reducedMotion || filled) return
    if (!active) return
    const timer = setTimeout(() => setFilled(true), 180)
    return () => clearTimeout(timer)
  }, [active, reducedMotion, filled])

  const have = [
    { skill: 'React', level: 84 },
    { skill: 'JavaScript', level: 80 },
    { skill: 'SQL', level: 68 }
  ]

  const missing = [
    { skill: 'Docker', importance: 5 },
    { skill: 'Automated testing', importance: 4 },
    { skill: 'Redis caching', importance: 3 }
  ]

  return (
    <Card className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <div className="space-y-3">
        <p className="text-xs font-semibold text-ink">You have</p>
        {have.map(item => (
          <div key={item.skill} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-ink">{item.skill}</span>
              <span className="text-muted">{filled ? `${item.level}%` : '0%'}</span>
            </div>
            <ProgressBar
              value={filled ? item.level : 0}
              tone="success"
              label={`${item.skill} proficiency`}
            />
          </div>
        ))}
      </div>

      <div className="space-y-3 sm:border-l sm:border-line sm:pl-5">
        <p className="text-xs font-semibold text-ink">Missing for Full Stack Developer</p>
        <ul className="space-y-2.5">
          {missing.map(item => (
            <li key={item.skill} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-ink">{item.skill}</span>
                <span className="text-muted whitespace-nowrap">Importance {item.importance}/5</span>
              </div>
              <div className="flex items-center gap-1" aria-hidden="true">
                {[1, 2, 3, 4, 5].map(dot => (
                  <span
                    key={dot}
                    className={`w-2 h-2 rounded-full ${
                      dot <= item.importance ? 'bg-warning' : 'bg-subtle border border-line'
                    }`}
                  />
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}

const QuizStepMock = ({ active, reducedMotion }) => {
  const [score, setScore] = useState(reducedMotion ? 80 : 0)

  useEffect(() => {
    if (reducedMotion) {
      setScore(80)
      return
    }
    if (!active || score === 80) return
    let rafId = null
    const duration = 700
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration)
      setScore(Math.round((1 - Math.pow(1 - t, 3)) * 80))
      if (t < 1) rafId = requestAnimationFrame(step)
    }
    rafId = requestAnimationFrame(step)
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [active, reducedMotion, score])

  const options = [
    '200 OK',
    '401 Unauthorized',
    '404 Not Found',
    '503 Service Unavailable'
  ]
  const radius = 26
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (score / 100) * circumference

  return (
    <Card className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-muted">
          <span>Question 4 of 10</span>
          <span>Backend APIs</span>
        </div>
        <ProgressBar value={40} label="Quiz progress" />
      </div>

      <p className="text-sm font-medium text-ink">
        Which HTTP status code indicates an expired or invalid auth token?
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {options.map((opt, idx) => {
          const selected = idx === 1
          return (
            <div
              key={opt}
              className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${
                selected
                  ? 'border-accent bg-accent/10 text-ink font-medium'
                  : 'border-line bg-canvas text-muted'
              }`}
            >
              <span className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 ${
                selected ? 'border-accent bg-accent text-accent-fg' : 'border-line'
              }`}>
                {selected && <Check className="w-2.5 h-2.5" strokeWidth={2.5} />}
              </span>
              <span>{opt}</span>
            </div>
          )
        })}
      </div>

      <div className="pt-3 border-t border-line flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-muted">Latest benchmark</p>
          <p className="text-sm font-semibold text-ink">Server-graded score</p>
        </div>
        <div className="relative w-16 h-16 flex items-center justify-center flex-shrink-0">
          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="rgb(var(--bg-subtle))"
              strokeWidth="5"
            />
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="rgb(var(--success))"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <span className="absolute text-xs font-semibold text-ink">{score}%</span>
        </div>
      </div>
    </Card>
  )
}

const RoadmapStepMock = ({ active, reducedMotion }) => {
  const [checkedSecond, setCheckedSecond] = useState(reducedMotion)

  useEffect(() => {
    if (reducedMotion || checkedSecond) return
    if (!active) return
    const timer = setTimeout(() => setCheckedSecond(true), 350)
    return () => clearTimeout(timer)
  }, [active, reducedMotion, checkedSecond])

  const phases = [
    { label: 'Phase 1', title: 'Automated testing & APIs', week: 'Weeks 1-4', done: true },
    { label: 'Phase 2', title: 'Docker & deployment', week: 'Weeks 5-8', done: false },
    { label: 'Phase 3', title: 'Caching & system design', week: 'Weeks 9-12', done: false }
  ]

  return (
    <Card className="space-y-4">
      <div className="space-y-2.5">
        {phases.map((p, idx) => (
          <div key={p.label} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`w-6 h-6 rounded-full border text-xs font-medium flex items-center justify-center flex-shrink-0 ${
                p.done ? 'bg-success/15 border-success/40 text-success' : 'bg-canvas border-line text-muted'
              }`}>
                {idx + 1}
              </span>
              <span className="text-xs font-medium text-ink truncate">{p.title}</span>
            </div>
            <Badge variant={p.done ? 'success' : 'neutral'}>{p.week}</Badge>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-line space-y-2">
        <p className="text-xs font-semibold text-ink">Today&apos;s tasks</p>
        <div className="flex items-center gap-2.5 p-2 rounded-lg border border-line bg-canvas text-xs">
          <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" strokeWidth={1.75} />
          <span className="text-muted line-through">Write unit tests for profile validator</span>
        </div>
        <div className="flex items-center gap-2.5 p-2 rounded-lg border border-line bg-canvas text-xs transition-colors duration-200">
          {checkedSecond ? (
            <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" strokeWidth={1.75} />
          ) : (
            <span className="w-4 h-4 rounded border border-line flex-shrink-0" aria-hidden="true" />
          )}
          <span className={checkedSecond ? 'text-muted line-through' : 'text-ink'}>
            Build multi-stage Dockerfile for Express API
          </span>
        </div>
      </div>
    </Card>
  )
}

const STEPS = [
  {
    number: '01',
    title: 'Upload your resume',
    tintClass: 'bg-tint-blue',
    copy: 'Upload a PDF resume up to 5 pages. Mentora parses the text on the server and pulls out the skills and project context you already have.',
    bullets: [
      'Validates PDF format and page count',
      'Keeps files private with 7-day signed links',
      'Extracts structured skills from your history'
    ],
    Mock: ResumeStepMock
  },
  {
    number: '02',
    title: 'See your skill gaps',
    tintClass: 'bg-tint-yellow',
    copy: 'Your parsed resume is compared against the requirements of your target career. Missing skills are listed alongside how important each one is.',
    bullets: [
      'Proficiency bars grounded in resume evidence',
      'Missing skills ranked 1 to 5 by importance',
      'Directly feeds your roadmap and video picks'
    ],
    Mock: SkillGapStepMock
  },
  {
    number: '03',
    title: 'Take a short quiz',
    tintClass: 'bg-tint-sky',
    copy: 'Answer 10 role-specific questions at beginner, intermediate, or advanced difficulty. Answers are graded on the server so your score is trustworthy.',
    bullets: [
      'Keyboard shortcuts 1-4 and arrow navigation',
      'Per-topic breakdown of strengths and gaps',
      'Full question-by-question answer review'
    ],
    Mock: QuizStepMock
  },
  {
    number: '04',
    title: 'Follow your weekly roadmap',
    tintClass: 'bg-tint-cream',
    copy: 'Turn your skill gaps into a multi-phase plan with curated documentation links and daily study tasks. Check off progress to maintain a real streak.',
    bullets: [
      'Ordered phases with tracked task completion',
      '7 focused daily tasks drawn from active gaps',
      '12-week study calendar from completed dates'
    ],
    Mock: RoadmapStepMock
  }
]

export default STEPS
