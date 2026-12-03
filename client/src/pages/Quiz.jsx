import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Check,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  ArrowLeft,
  ArrowRight
} from 'lucide-react'
import DashboardLayout from '../components/layout/DashboardLayout'
import ReadinessRing from '../components/dashboard/ReadinessRing'
import { Button, Card, Badge, ProgressBar, PageHeader, CardSkeleton } from '../components/ui'
import { quizAPI, profileAPI } from '../services/api'

const MAX_CLIENT_RETRIES = 2
const RETRY_DELAY_MS = 1500

const Quiz = () => {
  const [questions, setQuestions] = useState([])
  const [quizId, setQuizId] = useState(null)
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [showReview, setShowReview] = useState(false)
  const [error, setError] = useState(null)
  const [career, setCareer] = useState('Full Stack Developer')
  const [retryCount, setRetryCount] = useState(0)
  const [currentDifficulty, setCurrentDifficulty] = useState('intermediate')

  const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms))

  const fetchQuestions = useCallback(async (retries = 0) => {
    let retrying = false
    setLoading(true)
    setError(null)
    setRetryCount(retries)
    setQuestions([])
    setQuizId(null)
    setResult(null)
    setShowReview(false)
    setCurrent(0)
    setAnswers({})

    try {
      let targetCareer = 'Full Stack Developer'
      try {
        const profileRes = await profileAPI.get()
        if (profileRes.data?.targetCareer) {
          targetCareer = profileRes.data.targetCareer
        }
      } catch {
        // profile not set — use default career
      }
      setCareer(targetCareer)

      const res = await quizAPI.getQuestions(targetCareer)
      const qs = res.data?.questions
      const id = res.data?.quizId
      const diff = res.data?.difficulty || 'intermediate'

      if (!qs || !Array.isArray(qs) || qs.length === 0 || !id) {
        throw new Error('No questions returned from server')
      }
      setQuestions(qs)
      setQuizId(id)
      setCurrentDifficulty(diff)
    } catch (err) {
      // Only retry transient failures (network or 5xx). Never retry 4xx such as rate limits.
      const status = err.response?.status
      const transient = !status || status >= 500
      if (transient && retries < MAX_CLIENT_RETRIES) {
        retrying = true
        setRetryCount(retries + 1)
        await delay(RETRY_DELAY_MS)
        return fetchQuestions(retries + 1)
      }
      setError(err.response?.data?.error || err.message || 'Failed to load questions. Please try again.')
    } finally {
      if (!retrying) {
        setLoading(false)
      }
    }
  }, [])

  // React StrictMode runs effects twice in development; fetch only once per mount.
  const didInit = useRef(false)
  useEffect(() => {
    if (didInit.current) return
    didInit.current = true
    fetchQuestions(0)
  }, [fetchQuestions])

  const handleAnswer = useCallback((qId, answer) => {
    setAnswers(prev => ({ ...prev, [qId]: answer }))
  }, [])

  // Keyboard shortcuts: 1-4 to pick options, ArrowLeft / ArrowRight to move between questions
  useEffect(() => {
    if (loading || submitting || result || questions.length === 0) return

    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return

      const q = questions[current]
      if (!q) return

      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1
        if (q.options?.[idx]) {
          e.preventDefault()
          handleAnswer(q.id, q.options[idx])
        }
      } else if (e.key === 'ArrowLeft' && current > 0) {
        e.preventDefault()
        setCurrent(c => Math.max(0, c - 1))
      } else if (e.key === 'ArrowRight' && current < questions.length - 1) {
        e.preventDefault()
        setCurrent(c => Math.min(questions.length - 1, c + 1))
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [loading, submitting, result, questions, current, handleAnswer])

  const handleRestart = () => {
    const answered = questions.filter(question => Boolean(answers[question.id])).length
    if (!result && answered > 0) {
      const confirmed = window.confirm(
        `You have answered ${answered} of ${questions.length} questions. Start a new quiz and discard current answers?`
      )
      if (!confirmed) return
    }
    fetchQuestions(0)
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    setError(null)
    try {
      const res = await quizAPI.submit({ quizId, answers })
      setResult(res.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit quiz. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // Loading state
  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto space-y-5">
          <PageHeader
            title="Skill assessment"
            subtitle={
              retryCount > 0
                ? `Retrying quiz generation (attempt ${retryCount + 1})...`
                : `Preparing questions for ${career}...`
            }
          />
          <CardSkeleton lines={5} />
        </div>
      </DashboardLayout>
    )
  }

  // Load error or empty state
  if (error || questions.length === 0) {
    return (
      <DashboardLayout>
        <div className="max-w-2xl mx-auto space-y-6">
          <PageHeader
            title="Skill assessment"
            subtitle="Benchmark your practical knowledge for your target role."
          />
          <Card className="text-center py-12 space-y-4">
            <div className="w-11 h-11 rounded-lg bg-danger/10 border border-danger/25 flex items-center justify-center mx-auto text-danger">
              <AlertCircle className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <h2 className="font-serif text-xl font-medium text-ink">Failed to load questions</h2>
              <p className="text-sm text-muted max-w-md mx-auto">
                {error || 'No quiz questions were returned. Please try again.'}
              </p>
            </div>
            <div>
              <Button onClick={() => fetchQuestions(0)}>Try again</Button>
            </div>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  // Results state
  if (result) {
    const correctTotal = result.correctCount ?? result.review?.filter(r => r.isCorrect).length ?? 0
    const questionTotal = result.total ?? result.review?.length ?? questions.length

    return (
      <DashboardLayout>
        <div className="max-w-3xl mx-auto space-y-6">
          <PageHeader
            title="Quiz results"
            subtitle={`${career} · ${currentDifficulty.charAt(0).toUpperCase() + currentDifficulty.slice(1)} level`}
          />

          <Card className="reveal bg-tint-blue flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
              <ReadinessRing value={result.score} size={136} />
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted">Skill quiz score</p>
                <p className="font-serif text-2xl font-medium text-ink leading-tight">
                  {result.score >= 70 ? 'Strong foundation' : result.score >= 40 ? 'Developing skills' : 'Needs fundamentals review'}
                </p>
                <p className="text-sm text-muted">
                  {correctTotal} of {questionTotal} questions answered correctly
                </p>
              </div>
            </div>
            <Badge
              variant={result.score >= 70 ? 'success' : result.score >= 40 ? 'warning' : 'danger'}
              className="self-center sm:self-start flex-shrink-0"
            >
              {result.score >= 70 ? 'Strong foundation' : result.score >= 40 ? 'Developing' : 'Needs review'}
            </Badge>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <Card className="space-y-3">
              <h2 className="font-serif text-lg font-medium text-ink">Strengths</h2>
              <ul className="space-y-2">
                {result.strengths?.map((s, i) => (
                  <li key={`${s}-${i}`} className="flex items-start gap-2.5 text-sm text-ink">
                    <Check className="w-4 h-4 text-success mt-0.5 flex-shrink-0" strokeWidth={1.75} />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="space-y-3">
              <h2 className="font-serif text-lg font-medium text-ink">Areas to improve</h2>
              <ul className="space-y-2">
                {result.weaknesses?.map((w, i) => (
                  <li key={`${w}-${i}`} className="flex items-start gap-2.5 text-sm text-ink">
                    <ArrowRight className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" strokeWidth={1.75} />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {result.recommendations?.length > 0 && (
            <Card className="space-y-3">
              <h2 className="font-serif text-lg font-medium text-ink">Recommendations</h2>
              <ul className="space-y-2">
                {result.recommendations.map((r, i) => (
                  <li key={`${r}-${i}`} className="text-sm text-muted leading-relaxed">
                    • {r}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {Array.isArray(result.review) && result.review.length > 0 && (
            <Card>
              <button
                type="button"
                onClick={() => setShowReview(prev => !prev)}
                aria-expanded={showReview}
                className="w-full flex items-center justify-between text-left text-base font-medium text-ink min-h-[44px]"
              >
                <span>
                  Review answers ({correctTotal}/{result.review.length} correct)
                </span>
                {showReview ? (
                  <ChevronUp className="w-4 h-4 text-muted" strokeWidth={1.75} />
                ) : (
                  <ChevronDown className="w-4 h-4 text-muted" strokeWidth={1.75} />
                )}
              </button>

              {showReview && (
                <div className="mt-4 pt-4 border-t border-line space-y-3">
                  {result.review.map((item, idx) => (
                    <div key={item.id || idx} className="p-4 rounded-xl border border-line bg-canvas space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium text-ink">
                          {idx + 1}. {item.question}
                        </p>
                        <Badge variant={item.isCorrect ? 'success' : 'danger'} className="flex-shrink-0">
                          {item.isCorrect ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                              Correct
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                              Incorrect
                            </>
                          )}
                        </Badge>
                      </div>
                      {item.topic && <p className="text-xs text-muted">Topic: {item.topic}</p>}
                      <div className="text-[13px] space-y-1 pt-1">
                        <p className="text-muted">
                          Your answer: <span className="font-medium text-ink">{item.yourAnswer || 'No answer selected'}</span>
                        </p>
                        {!item.isCorrect && (
                          <p className="text-success">
                            Correct answer: <span className="font-medium">{item.correctAnswer}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <Button variant="secondary" onClick={handleRestart} className="flex-1">
              {result.score > 80
                ? 'Take next challenge'
                : result.score > 40
                  ? 'Retake to improve score'
                  : 'Retry fundamentals'}
            </Button>
            <Button to="/roadmap" className="flex-1">
              View roadmap
            </Button>
            <Button to="/job-fit" variant="secondary" className="flex-1">
              Check job fit
            </Button>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  // Active quiz view
  const q = questions[current]
  const progressPct = questions.length > 0 ? ((current + 1) / questions.length) * 100 : 0
  const answeredCount = questions.filter(question => Boolean(answers[question.id])).length
  const allAnswered = questions.length > 0 && answeredCount === questions.length

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-5">
        <PageHeader
          title="Skill assessment"
          subtitle={`${career} · ${currentDifficulty.charAt(0).toUpperCase() + currentDifficulty.slice(1)} level`}
          actions={
            <Button variant="secondary" size="sm" onClick={handleRestart} disabled={submitting}>
              New quiz
            </Button>
          }
        />

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-danger/10 border border-danger/25 text-danger text-sm">
            {error}
          </div>
        )}

        <Card className="space-y-5">
          <div className="space-y-2" aria-live="polite">
            <div className="flex items-center justify-between text-[13px] text-muted">
              <span>Question {current + 1} of {questions.length}</span>
              <span>{answeredCount} of {questions.length} answered</span>
            </div>
            <ProgressBar value={progressPct} label={`Question ${current + 1} of ${questions.length}`} />
          </div>

          <div className="space-y-2">
            {q?.topic && <Badge variant="accent">{q.topic}</Badge>}
            <h2 className="font-serif text-xl font-medium text-ink leading-snug pt-1">
              {q?.question}
            </h2>
          </div>

          <div className="space-y-2.5" role="radiogroup" aria-label={q?.question}>
            {q?.options?.map((opt, i) => {
              const selected = answers[q.id] === opt
              return (
                <button
                  key={`${q.id}-${opt}`}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={submitting}
                  onClick={() => handleAnswer(q.id, opt)}
                  className={`w-full text-left px-4 py-3.5 min-h-[48px] rounded-xl border text-[15px] transition-colors duration-150 flex items-start gap-3 disabled:opacity-60 ${
                    selected
                      ? 'border-accent bg-accent/10 text-ink font-medium'
                      : 'border-line bg-canvas text-ink hover:bg-subtle'
                  }`}
                >
                  <span className={`text-xs font-medium px-2 py-0.5 rounded border mt-0.5 flex-shrink-0 ${
                    selected ? 'border-accent bg-accent text-accent-fg' : 'border-line bg-surface text-muted'
                  }`}>
                    {i + 1}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              )
            })}
          </div>

          <p className="text-xs text-muted">
            Keyboard shortcuts: keys 1–4 select an option; left and right arrows switch questions.
          </p>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-line">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCurrent(c => c - 1)}
              disabled={current === 0 || submitting}
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
              Previous
            </Button>

            {current === questions.length - 1 ? (
              <Button
                onClick={handleSubmit}
                loading={submitting}
                disabled={!allAnswered}
              >
                {submitting ? 'Submitting...' : `Submit quiz (${answeredCount}/${questions.length})`}
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => setCurrent(c => c + 1)}
                disabled={submitting}
              >
                Next
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Button>
            )}
          </div>
        </Card>

        {/* Question navigation dots */}
        <div className="flex flex-wrap gap-2 justify-center" aria-label="Question navigator">
          {questions.map((question, i) => {
            const isCurrent = i === current
            const isAnswered = Boolean(answers[question.id])
            return (
              <button
                key={question.id}
                type="button"
                disabled={submitting}
                onClick={() => setCurrent(i)}
                aria-label={`Go to question ${i + 1}${isAnswered ? ', answered' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
                className={`w-11 h-11 sm:w-9 sm:h-9 rounded-lg text-xs font-medium transition-colors duration-150 border disabled:opacity-50 ${
                  isCurrent
                    ? 'bg-accent text-accent-fg border-accent'
                    : isAnswered
                      ? 'bg-accent/10 border-accent/30 text-accent'
                      : 'bg-surface border-line text-muted hover:text-ink'
                }`}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
      </div>
    </DashboardLayout>
  )
}

export default Quiz
