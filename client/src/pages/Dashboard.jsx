import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  FileText,
  Map,
  Briefcase,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  ArrowRight,
  Flame,
  ListChecks,
  Target
} from 'lucide-react'
import DashboardLayout from '../components/layout/DashboardLayout'
import {
  Button,
  Card,
  Badge,
  ProgressBar,
  CardSkeleton,
  EmptyState,
  PageHeader
} from '../components/ui'
import ActivityCalendar from '../components/ui/ActivityCalendar'
import ReadinessRing from '../components/dashboard/ReadinessRing'
import SkillRadar from '../components/dashboard/SkillRadar'
import {
  profileAPI,
  progressAPI,
  resumeAPI,
  roadmapAPI,
  jobsAPI,
  recommendationsAPI
} from '../services/api'

const isExpectedEmptyError = (err) => {
  const status = err?.response?.status
  return status === 400 || status === 404
}

const Reveal = ({ i = 0, className = '', children }) => (
  <div className={`reveal ${className}`} style={{ '--i': i }}>
    {children}
  </div>
)

const SectionHeading = ({ title, linkTo, linkLabel }) => (
  <div className="flex items-center justify-between gap-2">
    <h2 className="font-serif text-xl font-medium text-ink">{title}</h2>
    {linkTo && (
      <Link to={linkTo} className="text-[13px] text-accent hover:underline font-medium">
        {linkLabel}
      </Link>
    )}
  </div>
)

const ImportanceDots = ({ value }) => (
  <span className="inline-flex items-center gap-1" aria-hidden="true">
    {[1, 2, 3, 4, 5].map(n => (
      <span key={n} className={`w-1.5 h-1.5 rounded-full ${n <= value ? 'bg-warning' : 'bg-line'}`} />
    ))}
  </span>
)

const getTimeGreeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

const Dashboard = () => {
  const [profile, setProfile] = useState(null)
  const [progress, setProgress] = useState(null)
  const [resumeAnalysis, setResumeAnalysis] = useState(null)
  const [roadmap, setRoadmap] = useState(null)
  const [jobs, setJobs] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    setLoadError(null)
    let hadUnexpectedFailure = false

    const safeCall = async (fn, allowEmpty = true) => {
      try {
        return await fn()
      } catch (err) {
        if (!allowEmpty || !isExpectedEmptyError(err)) {
          hadUnexpectedFailure = true
        }
        return null
      }
    }

    try {
      const [profileRes, progressRes, jobsRes, coursesRes, analysisRes, roadmapRes] = await Promise.all([
        safeCall(() => profileAPI.get(), true),
        safeCall(() => progressAPI.get(), false),
        safeCall(() => jobsAPI.getRecommendations(), true),
        safeCall(() => recommendationsAPI.getLearning(), true),
        safeCall(() => resumeAPI.getAnalysis(), true),
        safeCall(() => roadmapAPI.get(), true)
      ])

      if (profileRes?.data) setProfile(profileRes.data)
      if (progressRes?.data) setProgress(progressRes.data)
      if (jobsRes?.data?.jobs) setJobs(jobsRes.data.jobs.slice(0, 4))
      if (coursesRes?.data?.courses) setCourses(coursesRes.data.courses.slice(0, 4))
      if (analysisRes?.data?.analysis) setResumeAnalysis(analysisRes.data.analysis)
      if (roadmapRes?.data?.phases) setRoadmap(roadmapRes.data)

      if (hadUnexpectedFailure) {
        const msg = 'Some dashboard data could not be loaded.'
        setLoadError(msg)
        toast.error(msg)
      }
    } catch (err) {
      const msg = err.message || 'Failed to load dashboard data.'
      setLoadError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleCompleteTodayTask = async (taskId) => {
    if (!progress || progress.isFallback) return
    const prevProgress = progress

    setProgress(prev => {
      if (!prev || !Array.isArray(prev.dailyTasks)) return prev
      const updatedTasks = prev.dailyTasks.map(t => (t.id === taskId ? { ...t, completed: true } : t))
      const completedTasks = updatedTasks.filter(t => t.completed).length
      const overallProgress = updatedTasks.length > 0 ? Math.round((completedTasks / updatedTasks.length) * 100) : 0
      return { ...prev, dailyTasks: updatedTasks, completedTasks, overallProgress }
    })

    try {
      const res = await progressAPI.update(taskId, true)
      if (res?.data && Array.isArray(res.data.dailyTasks)) {
        setProgress(res.data)
      }
    } catch (err) {
      setProgress(prevProgress)
      toast.error(err.response?.data?.error || 'Failed to update task.')
    }
  }

  const firstName = profile?.fullName?.trim().split(' ')[0] || 'there'
  const hasProfile = Boolean(profile?.fullName && profile?.targetCareer)
  const hasResume = Boolean(
    resumeAnalysis && (
      resumeAnalysis.skillLevels?.length > 0 ||
      resumeAnalysis.skills?.length > 0 ||
      resumeAnalysis.gapSeverity?.length > 0 ||
      resumeAnalysis.skillGaps?.length > 0
    )
  )
  const hasRoadmap = Boolean(roadmap?.phases?.length > 0)
  const quizScore = progress?.skillScore ?? profile?.lastQuizScore ?? 0
  const quizTaken = quizScore > 0 || Boolean(profile?.quizTakenAt)
  const streak = progress?.streak ?? 0

  const allDailyTasks = Array.isArray(progress?.dailyTasks) ? progress.dailyTasks : []
  const unfinishedTasks = allDailyTasks.filter(t => !t.completed).slice(0, 3)
  const doneToday = allDailyTasks.filter(t => t.completed).length

  const roadmapPhases = hasRoadmap
    ? roadmap.phases.map((phase, idx) => {
        const tasks = Array.isArray(phase.tasks) ? phase.tasks : []
        const completedCount = tasks.filter(t => t.completed).length
        const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0
        const status = pct === 100 ? 'completed' : pct > 0 ? 'in-progress' : 'pending'
        return {
          key: `${phase.title}-${idx}`,
          phaseNumber: idx + 1,
          title: phase.title?.replace(/^Phase \d+:\s*/, '') || phase.title,
          duration: phase.duration,
          completedCount,
          totalCount: tasks.length,
          progress: pct,
          status
        }
      })
    : []

  const activePhase =
    roadmapPhases.find(p => p.status !== 'completed') ||
    roadmapPhases[roadmapPhases.length - 1] ||
    null

  const roadmapTotals = roadmapPhases.reduce(
    (acc, p) => ({ done: acc.done + p.completedCount, total: acc.total + p.totalCount }),
    { done: 0, total: 0 }
  )
  const roadmapPct = roadmapTotals.total > 0 ? Math.round((roadmapTotals.done / roadmapTotals.total) * 100) : 0

  // Career readiness: quiz 40% + roadmap completion 40% + profile/resume setup 20%
  const setupPct = (hasProfile ? 50 : 0) + (hasResume ? 50 : 0)
  const readiness = Math.round(quizScore * 0.4 + roadmapPct * 0.4 + setupPct * 0.2)

  const opportunities = [
    hasRoadmap
      ? { text: 'finish more roadmap tasks', to: '/roadmap', gain: 0.4 * (100 - roadmapPct) }
      : { text: 'generate your roadmap', to: '/roadmap', gain: 0.4 * 100 },
    { text: quizTaken ? 'retake the skill quiz' : 'take the skill quiz', to: '/quiz', gain: 0.4 * (100 - quizScore) },
    { text: hasResume ? 'complete your profile' : 'upload your resume', to: hasResume ? '/profile' : '/resume', gain: 0.2 * (100 - setupPct) }
  ].sort((a, b) => b.gain - a.gain)
  const topOpportunity = opportunities[0].gain >= 1 ? opportunities[0] : null

  const upNextTask = (() => {
    if (!hasRoadmap || !activePhase) return null
    const tasks = Array.isArray(roadmap.phases[activePhase.phaseNumber - 1]?.tasks)
      ? roadmap.phases[activePhase.phaseNumber - 1].tasks
      : []
    return tasks.find(t => !t.completed) || null
  })()

  const setupSteps = [
    { key: 'profile', label: 'Complete profile', done: hasProfile, to: '/profile' },
    { key: 'resume', label: 'Upload resume', done: hasResume, to: '/resume' },
    { key: 'quiz', label: 'Take skill quiz', done: quizTaken, to: '/quiz' },
    { key: 'roadmap', label: 'Generate roadmap', done: hasRoadmap, to: '/roadmap' },
    { key: 'tasks', label: 'Get daily tasks', done: allDailyTasks.length > 0, to: '/progress' }
  ]
  const setupDone = setupSteps.filter(s => s.done).length
  const nextStep = setupSteps.find(s => !s.done)

  const skillLevels = (Array.isArray(resumeAnalysis?.skillLevels) ? resumeAnalysis.skillLevels : [])
    .filter(s => s && s.skill && Number.isFinite(Number(s.level)))
    .map(s => ({ skill: String(s.skill), level: Number(s.level) }))
  const identifiedSkills = Array.isArray(resumeAnalysis?.skills) ? resumeAnalysis.skills : []
  const gapSeverity = Array.isArray(resumeAnalysis?.gapSeverity) ? resumeAnalysis.gapSeverity : []
  const rawSkillGaps = Array.isArray(resumeAnalysis?.skillGaps) ? resumeAnalysis.skillGaps : []

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="h-9 w-64 bg-subtle rounded-lg animate-pulse" />
            <div className="h-4 w-80 bg-subtle rounded-lg animate-pulse" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8"><CardSkeleton lines={5} /></div>
            <div className="lg:col-span-4"><CardSkeleton lines={5} /></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CardSkeleton lines={6} />
            <CardSkeleton lines={6} />
          </div>
        </div>
      </DashboardLayout>
    )
  }

  const dateLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <Reveal i={0}>
          <PageHeader
            title={`${getTimeGreeting()}, ${firstName}`}
            subtitle={
              hasProfile
                ? `${dateLabel} · Target role: ${profile.targetCareer}`
                : `${dateLabel} · Set your target role to tailor your plan.`
            }
            actions={
              nextStep ? (
                <Button to={nextStep.to} size="sm">
                  {nextStep.label}
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Button>
              ) : null
            }
          />
        </Reveal>

        {loadError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-danger/10 border border-danger/25 text-danger text-sm flex items-center justify-between gap-3"
          >
            <span>{loadError}</span>
            <Button variant="secondary" size="sm" onClick={fetchData}>
              Retry
            </Button>
          </div>
        )}

        {/* Setup checklist (hidden once everything is done) */}
        {setupDone < setupSteps.length && (
          <Reveal i={1}>
            <Card className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-lg bg-highlight text-highlight-fg flex items-center justify-center">
                    <ListChecks className="w-[18px] h-[18px]" strokeWidth={1.75} />
                  </span>
                  <div>
                    <h2 className="font-serif text-lg font-medium text-ink leading-tight">Get set up</h2>
                    <p className="text-[13px] text-muted">{setupDone} of {setupSteps.length} steps done</p>
                  </div>
                </div>
                <div className="w-32 sm:w-48">
                  <ProgressBar value={(setupDone / setupSteps.length) * 100} label="Setup progress" />
                </div>
              </div>
              <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {setupSteps.map((step, idx) => (
                  <li key={step.key}>
                    <Link
                      to={step.to}
                      className={`flex items-center gap-2.5 px-3.5 py-3 rounded-lg border text-sm transition-colors duration-150 ${
                        step.done
                          ? 'border-line bg-canvas text-muted'
                          : step === nextStep
                            ? 'border-accent bg-accent/10 text-ink font-medium'
                            : 'border-line bg-canvas text-ink hover:border-accent'
                      }`}
                    >
                      {step.done ? (
                        <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" strokeWidth={1.75} />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-muted text-[11px] leading-[14px] text-center flex-shrink-0">
                          {idx + 1}
                        </span>
                      )}
                      <span className={step.done ? 'line-through' : ''}>{step.label}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </Card>
          </Reveal>
        )}

        {/* Today + Readiness */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <Reveal i={2} className="lg:col-span-8">
            <Card className="h-full space-y-5">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-line">
                <div>
                  <h2 className="font-serif text-xl font-medium text-ink">Today</h2>
                  <p className="text-[13px] text-muted mt-0.5">Next tasks to move your plan forward</p>
                </div>
                <Link
                  to="/progress"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline flex-shrink-0"
                >
                  All tasks
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-line bg-canvas px-3.5 py-3">
                  <p className="text-xs text-muted flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-warning" strokeWidth={1.75} />
                    Streak
                  </p>
                  <p className="font-serif text-2xl font-medium text-ink mt-0.5">
                    {streak}<span className="text-sm text-muted font-sans"> {streak === 1 ? 'day' : 'days'}</span>
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-canvas px-3.5 py-3">
                  <p className="text-xs text-muted flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-success" strokeWidth={1.75} />
                    Tasks done
                  </p>
                  <p className="font-serif text-2xl font-medium text-ink mt-0.5">
                    {doneToday}<span className="text-sm text-muted font-sans"> / {allDailyTasks.length}</span>
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-canvas px-3.5 py-3">
                  <p className="text-xs text-muted flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-accent" strokeWidth={1.75} />
                    Quiz score
                  </p>
                  <p className="font-serif text-2xl font-medium text-ink mt-0.5">
                    {quizTaken ? quizScore : '—'}
                    {quizTaken && <span className="text-sm text-muted font-sans">%</span>}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {unfinishedTasks.length > 0 ? (
                  unfinishedTasks.map(task => (
                    <div
                      key={task.id}
                      className="flex items-start gap-3 p-3.5 rounded-lg border border-line bg-canvas"
                    >
                      <button
                        type="button"
                        onClick={() => handleCompleteTodayTask(task.id)}
                        aria-label={`Mark "${task.title}" as completed`}
                        className="mt-0.5 w-6 h-6 rounded border border-line bg-surface hover:border-accent hover:bg-accent/10 flex items-center justify-center flex-shrink-0 transition-colors duration-150"
                      >
                        <Check className="w-3.5 h-3.5 text-transparent hover:text-accent" strokeWidth={2} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink">{task.title}</p>
                        <p className="text-xs text-muted mt-0.5">
                          {task.type || 'Learning'}{task.duration ? ` · ${task.duration}` : ''}
                        </p>
                      </div>
                      {task.priority && (
                        <Badge variant={task.priority === 'high' ? 'warning' : 'neutral'}>{task.priority}</Badge>
                      )}
                    </div>
                  ))
                ) : allDailyTasks.length > 0 ? (
                  <div className="p-5 rounded-lg border border-line bg-canvas text-center space-y-2">
                    <p className="text-sm font-medium text-ink">All current daily tasks completed</p>
                    <p className="text-[13px] text-muted">Generate a fresh set of tasks from your roadmap.</p>
                    <div className="pt-1">
                      <Button to="/progress" variant="secondary" size="sm">Go to daily tasks</Button>
                    </div>
                  </div>
                ) : (
                  <div className="p-5 rounded-lg border border-line bg-canvas flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-ink">No daily tasks yet</p>
                      <p className="text-[13px] text-muted mt-0.5">Generate tasks based on your profile and roadmap.</p>
                    </div>
                    <Button to="/progress" size="sm">Generate tasks</Button>
                  </div>
                )}
              </div>

              {activePhase && (
                <div className="pt-4 border-t border-line space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted">Active phase</span>
                    <span className="font-medium text-ink">
                      {activePhase.completedCount}/{activePhase.totalCount} tasks ({activePhase.progress}%)
                    </span>
                  </div>
                  <p className="text-sm font-medium text-ink truncate">
                    Phase {activePhase.phaseNumber}: {activePhase.title}
                  </p>
                  <ProgressBar value={activePhase.progress} label={`Phase ${activePhase.phaseNumber} progress`} />
                </div>
              )}
            </Card>
          </Reveal>

          <Reveal i={3} className="lg:col-span-4">
            <Card className="h-full bg-tint-blue flex flex-col items-center text-center gap-5">
              <div>
                <h2 className="font-serif text-xl font-medium text-ink">Career readiness</h2>
                <p className="text-[13px] text-muted mt-0.5">
                  {hasProfile ? `For ${profile.targetCareer}` : 'Based on your progress so far'}
                </p>
              </div>
              <ReadinessRing value={readiness} size={156} />
              <ul className="w-full space-y-2 text-sm text-left">
                {[
                  { label: 'Skill quiz', weight: '40%', value: quizScore },
                  { label: 'Roadmap done', weight: '40%', value: roadmapPct },
                  { label: 'Profile and resume', weight: '20%', value: setupPct }
                ].map(row => (
                  <li key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-ink">
                        {row.label} <span className="text-muted text-xs">· {row.weight}</span>
                      </span>
                      <span className="font-medium text-ink">{row.value}%</span>
                    </div>
                    <ProgressBar value={row.value} label={`${row.label} contribution`} />
                  </li>
                ))}
              </ul>
              <div className="w-full mt-auto space-y-3">
                {topOpportunity && (
                  <Link
                    to={topOpportunity.to}
                    className="flex items-center justify-between gap-2 w-full text-left rounded-lg bg-surface border border-line px-3.5 py-3 text-sm hover:border-accent transition-colors duration-150"
                  >
                    <span className="text-ink">
                      Biggest boost: <span className="font-medium">{topOpportunity.text}</span>
                      <span className="text-muted"> (up to +{Math.round(topOpportunity.gain)})</span>
                    </span>
                    <ArrowRight className="w-4 h-4 text-accent flex-shrink-0" strokeWidth={1.75} />
                  </Link>
                )}
                <p className="text-xs text-muted leading-relaxed">
                  A simple weighted score of your own progress, not a prediction of hiring outcomes.
                </p>
              </div>
            </Card>
          </Reveal>
        </div>

        {/* Skills + Roadmap */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <Reveal i={4} className="flex flex-col space-y-3">
            <SectionHeading
              title="Skills"
              linkTo={hasResume ? '/resume' : undefined}
              linkLabel="Re-analyze resume"
            />
            {hasResume ? (
              <Card className="flex-1 space-y-5">
                <p className="text-xs text-muted">Based on your resume analysis</p>

                {skillLevels.length >= 3 ? (
                  <SkillRadar skills={skillLevels} />
                ) : skillLevels.length > 0 ? (
                  <div className="space-y-3">
                    {skillLevels.map(item => (
                      <div key={item.skill} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-ink">{item.skill}</span>
                          <span className="text-muted text-[13px]">{item.level}%</span>
                        </div>
                        <ProgressBar value={item.level} tone="success" label={`${item.skill} proficiency`} />
                      </div>
                    ))}
                  </div>
                ) : identifiedSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {identifiedSkills.slice(0, 12).map(skill => (
                      <Badge key={skill} variant="neutral">{skill}</Badge>
                    ))}
                  </div>
                ) : null}

                {skillLevels.length >= 3 && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted justify-center">
                    {skillLevels.slice(0, 6).map(s => (
                      <span key={s.skill}>
                        <span className="text-ink font-medium">{s.skill}</span> {s.level}%
                      </span>
                    ))}
                  </div>
                )}

                {(gapSeverity.length > 0 || rawSkillGaps.length > 0) && (
                  <div className="pt-4 border-t border-line space-y-2.5">
                    <p className="text-[13px] font-medium text-ink">Missing skills for your target role</p>
                    <ul className="space-y-2">
                      {gapSeverity.length > 0
                        ? gapSeverity.slice(0, 5).map(item => (
                            <li key={item.skill} className="flex items-center justify-between gap-3 text-sm">
                              <span className="text-ink">{item.skill}</span>
                              <span className="inline-flex items-center gap-2 text-xs text-muted flex-shrink-0">
                                <ImportanceDots value={Number(item.importance) || 0} />
                                Importance {item.importance}/5
                              </span>
                            </li>
                          ))
                        : rawSkillGaps.slice(0, 5).map(skill => (
                            <li key={skill} className="text-sm text-ink">{skill}</li>
                          ))}
                    </ul>
                  </div>
                )}
              </Card>
            ) : (
              <EmptyState
                icon={FileText}
                title="No resume analysis yet"
                description="Upload your PDF resume to see identified skill levels and gaps for your target role."
                actionLabel="Upload resume"
                actionTo="/resume"
              />
            )}
          </Reveal>

          <Reveal i={5} className="flex flex-col space-y-3">
            <SectionHeading
              title="Roadmap"
              linkTo={hasRoadmap ? '/roadmap' : undefined}
              linkLabel="Full roadmap"
            />
            {hasRoadmap ? (
              <Card className="flex-1 flex flex-col gap-6">
                <ol className="relative space-y-6">
                  {roadmapPhases.slice(0, 4).map((phase, idx, arr) => (
                    <li key={phase.key} className="relative pl-10">
                      {idx < arr.length - 1 && (
                        <span className="absolute left-[15px] top-8 -bottom-6 w-px bg-line" aria-hidden="true" />
                      )}
                      <span
                        className={`absolute left-0 top-0 w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-semibold ${
                          phase.status === 'completed'
                            ? 'bg-success border-success text-accent-fg'
                            : phase.status === 'in-progress' || phase === activePhase
                              ? 'bg-highlight border-highlight text-highlight-fg'
                              : 'bg-surface border-line text-muted'
                        }`}
                      >
                        {phase.status === 'completed' ? (
                          <Check className="w-4 h-4" strokeWidth={2.25} />
                        ) : (
                          phase.phaseNumber
                        )}
                      </span>
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink">{phase.title}</p>
                            <p className="text-xs text-muted">
                              {phase.duration ? `${phase.duration} · ` : ''}
                              {phase.completedCount}/{phase.totalCount} tasks
                            </p>
                          </div>
                          <Badge
                            variant={
                              phase.status === 'completed' ? 'success' : phase.status === 'in-progress' ? 'accent' : 'neutral'
                            }
                          >
                            {phase.progress}%
                          </Badge>
                        </div>
                        <ProgressBar
                          value={phase.progress}
                          tone={phase.status === 'completed' ? 'success' : 'accent'}
                          label={`Phase ${phase.phaseNumber} completion`}
                        />
                      </div>
                    </li>
                  ))}
                </ol>

                {upNextTask && (
                  <div className="mt-auto rounded-xl bg-tint-yellow border border-line p-4 space-y-2">
                    <p className="text-xs font-medium text-muted">Up next in phase {activePhase.phaseNumber}</p>
                    <p className="text-sm font-semibold text-ink">{upNextTask.title}</p>
                    {upNextTask.description && (
                      <p className="text-[13px] text-muted leading-relaxed line-clamp-2">{upNextTask.description}</p>
                    )}
                    {Array.isArray(upNextTask.resources) && upNextTask.resources.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {upNextTask.resources.slice(0, 2).map((r, i) => {
                          const label = typeof r === 'object' && r ? r.name : r
                          const url = typeof r === 'object' && r ? r.url : null
                          return url ? (
                            <a
                              key={`${label}-${i}`}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                            >
                              {label}
                              <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
                            </a>
                          ) : null
                        })}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            ) : (
              <EmptyState
                icon={Map}
                title="No roadmap yet"
                description="Generate a structured multi-phase learning roadmap tailored to your skill gaps."
                actionLabel="Generate roadmap"
                actionTo="/roadmap"
              />
            )}
          </Reveal>
        </div>

        {/* Activity heatmap */}
        <Reveal i={6}>
          <ActivityCalendar activityDates={progress?.activityDates || []} />
        </Reveal>

        {/* Jobs + Learning */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <Reveal i={7} className="flex flex-col space-y-3">
            <SectionHeading title="Job matches" linkTo="/jobs" linkLabel="View all" />
            {jobs.length > 0 ? (
              <Card padding="p-0" className="flex-1 divide-y divide-line overflow-hidden">
                {jobs.map(job => (
                  <div key={job.link || `${job.title}-${job.company}`} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-ink truncate">{job.title}</p>
                      <p className="text-xs text-muted truncate">{job.company} · {job.location}</p>
                      {Array.isArray(job.matchedSkills) && job.matchedSkills.length > 0 && (
                        <p className="text-xs text-muted">Matched: {job.matchedSkills.slice(0, 3).join(', ')}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      <Badge variant="accent">{job.matchScore}% match</Badge>
                      <a
                        href={job.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                      >
                        View
                        <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </a>
                    </div>
                  </div>
                ))}
              </Card>
            ) : (
              <EmptyState
                icon={Briefcase}
                title="No job matches yet"
                description="Add your target career and skills in your profile to see matched job openings."
                actionLabel="Update profile"
                actionTo="/profile"
              />
            )}
            <Link
              to="/job-fit"
              className="flex items-center justify-between gap-3 rounded-xl bg-surface border border-line p-4 hover:border-accent transition-colors duration-150"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">Check a job</p>
                <p className="text-xs text-muted mt-0.5">
                  Paste any job description to score keyword overlap against your resume.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-accent flex-shrink-0" strokeWidth={1.75} />
            </Link>
          </Reveal>

          <Reveal i={8} className="flex flex-col space-y-3">
            <SectionHeading title="Learning picks" />
            {courses.length > 0 ? (
              <Card padding="p-0" className="flex-1 divide-y divide-line overflow-hidden">
                {courses.map(course => (
                  <a
                    key={course.link || course.title}
                    href={course.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 flex items-center gap-3.5 hover:bg-subtle/60 transition-colors duration-150"
                  >
                    {course.thumbnail ? (
                      <img
                        src={course.thumbnail}
                        alt=""
                        className="w-24 aspect-video object-cover rounded-lg border border-line flex-shrink-0"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-24 aspect-video rounded-lg border border-line bg-subtle flex items-center justify-center text-muted flex-shrink-0">
                        <BookOpen className="w-5 h-5" strokeWidth={1.75} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-medium text-ink line-clamp-2">{course.title}</p>
                      <p className="text-xs text-muted truncate">
                        {course.provider}{course.skill ? ` · ${course.skill}` : ''}
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-muted flex-shrink-0" strokeWidth={1.75} />
                  </a>
                ))}
              </Card>
            ) : (
              <EmptyState
                icon={BookOpen}
                title="No learning picks yet"
                description="Complete your profile or take a skill quiz to get curated learning videos."
                actionLabel="Take skill quiz"
                actionTo="/quiz"
              />
            )}
          </Reveal>
        </div>
      </div>
    </DashboardLayout>
  )
}

export default Dashboard
