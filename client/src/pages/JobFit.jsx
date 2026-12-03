import { useState, useEffect, useCallback, useRef } from 'react'
import toast from 'react-hot-toast'
import {
  AlertTriangle,
  Check,
  Copy,
  FileText,
  History,
  Info,
  Target,
  XCircle
} from 'lucide-react'
import DashboardLayout from '../components/layout/DashboardLayout'
import ReadinessRing from '../components/dashboard/ReadinessRing'
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  Input,
  PageHeader,
  Textarea
} from '../components/ui'
import { jobFitAPI } from '../services/api'

const MIN_JD_CHARS = 200
const MAX_JD_CHARS = 8000

const getInterpretation = (score, totalKeywords) => {
  if (totalKeywords === 0) {
    return 'No recognizable technical or role keywords were found in this description.'
  }
  if (score >= 75) {
    return 'Strong overlap with your resume and skills profile.'
  }
  if (score >= 50) {
    return 'Solid foundation with a few clear requirements to surface or learn.'
  }
  return 'Low keyword overlap so far; review the missing requirements below before applying.'
}

const formatTimestamp = (iso) => {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const JobFit = () => {
  const [jobTitle, setJobTitle] = useState('')
  const [company, setCompany] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [fieldError, setFieldError] = useState('')

  const [analyzing, setAnalyzing] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [history, setHistory] = useState([])
  const [result, setResult] = useState(null)
  const [activeHistoryId, setActiveHistoryId] = useState(null)
  const [needsResume, setNeedsResume] = useState(false)
  const [requestError, setRequestError] = useState('')
  const [copiedIndex, setCopiedIndex] = useState(null)

  const didInit = useRef(false)

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true)
    try {
      const res = await jobFitAPI.history()
      setHistory(Array.isArray(res.data?.history) ? res.data.history : [])
    } catch {
      // History failure should not block the analyzer form
    } finally {
      setLoadingHistory(false)
    }
  }, [])

  useEffect(() => {
    if (didInit.current) return
    didInit.current = true
    fetchHistory()
  }, [fetchHistory])

  const trimmedLength = jobDescription.trim().length

  const handleAnalyze = async (e) => {
    e.preventDefault()
    setFieldError('')
    setRequestError('')
    setNeedsResume(false)

    if (!trimmedLength) {
      setFieldError('Paste a job description to run a fit check.')
      return
    }
    if (trimmedLength < MIN_JD_CHARS) {
      setFieldError(`Add at least ${MIN_JD_CHARS} characters (currently ${trimmedLength}).`)
      return
    }
    if (trimmedLength > MAX_JD_CHARS) {
      setFieldError(`Keep the job description under ${MAX_JD_CHARS.toLocaleString()} characters.`)
      return
    }

    setAnalyzing(true)
    try {
      const res = await jobFitAPI.analyze({
        jobTitle: jobTitle.trim(),
        company: company.trim(),
        jobDescription: jobDescription.trim()
      })
      const data = res.data
      setResult(data)
      setActiveHistoryId(data.id || null)
      fetchHistory()
    } catch (err) {
      const status = err.response?.status
      const code = err.response?.data?.code
      const message = err.response?.data?.error || err.message || 'Unable to analyze job fit right now.'

      if (code === 'NO_RESUME') {
        setNeedsResume(true)
        setResult(null)
      } else if (status === 429) {
        setRequestError(message)
        toast.error(message)
      } else {
        setRequestError(message)
        toast.error(message)
      }
    } finally {
      setAnalyzing(false)
    }
  }

  const handleCopySuggestion = async (suggestion, index) => {
    try {
      await navigator.clipboard.writeText(suggestion)
      setCopiedIndex(index)
      toast.success('Copied suggestion to clipboard')
      setTimeout(() => setCopiedIndex(prev => (prev === index ? null : prev)), 2000)
    } catch {
      toast.error('Clipboard access was blocked by the browser.')
    }
  }

  const handleSelectHistory = (item) => {
    setNeedsResume(false)
    setRequestError('')
    setActiveHistoryId(item.id)
    setResult({
      ...item,
      isHistorySnapshot: true,
      strengths: [],
      bulletSuggestions: [],
      learningPlan: []
    })
  }

  const charTone = trimmedLength > MAX_JD_CHARS
    ? 'text-danger'
    : trimmedLength > 0 && trimmedLength < MIN_JD_CHARS
      ? 'text-warning'
      : 'text-muted'

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Job fit"
          subtitle="Paste a job description to see how your resume matches"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left column: Input form + Recent checks */}
          <div className="lg:col-span-5 space-y-6">
            <Card>
              <form onSubmit={handleAnalyze} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                  <Input
                    label="Job title (optional)"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Full Stack Engineer"
                    maxLength={120}
                  />
                  <Input
                    label="Company (optional)"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Linear"
                    maxLength={120}
                  />
                </div>

                <div className="space-y-1.5">
                  <Textarea
                    label="Job description"
                    value={jobDescription}
                    onChange={(e) => {
                      setJobDescription(e.target.value)
                      if (fieldError) setFieldError('')
                    }}
                    placeholder="Paste the full responsibilities and requirements section (200 to 8,000 characters)..."
                    rows={10}
                    error={fieldError}
                  />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted">Minimum {MIN_JD_CHARS} characters</span>
                    <span className={charTone}>
                      {trimmedLength.toLocaleString()} / {MAX_JD_CHARS.toLocaleString()} characters
                    </span>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  loading={analyzing}
                  disabled={analyzing}
                  className="w-full"
                >
                  <Target className="w-4 h-4" strokeWidth={1.75} />
                  {analyzing ? 'Checking fit...' : 'Check my fit'}
                </Button>
              </form>
            </Card>

            {/* History list */}
            <Card padding="p-0" className="overflow-hidden">
              <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-muted" strokeWidth={1.75} />
                  <h2 className="font-serif text-lg font-medium text-ink">Recent checks</h2>
                </div>
                <span className="text-xs text-muted">Last 10</span>
              </div>

              {loadingHistory ? (
                <div className="p-5 space-y-3">
                  <div className="h-10 rounded-lg bg-subtle animate-pulse" />
                  <div className="h-10 rounded-lg bg-subtle animate-pulse" />
                </div>
              ) : history.length > 0 ? (
                <ul className="divide-y divide-line">
                  {history.map(item => {
                    const selected = activeHistoryId === item.id
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectHistory(item)}
                          className={`w-full text-left px-5 py-3.5 min-h-[44px] flex items-center justify-between gap-3 transition-colors duration-150 ${
                            selected ? 'bg-accent/5' : 'hover:bg-subtle/60'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink truncate">{item.jobTitle}</p>
                            <p className="text-xs text-muted truncate">
                              {item.company ? `${item.company} · ` : ''}
                              {formatTimestamp(item.createdAt)}
                            </p>
                          </div>
                          <Badge variant={item.matchScore >= 70 ? 'success' : 'neutral'}>
                            {item.matchScore}% match
                          </Badge>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="px-5 py-6 text-sm text-muted">
                  Your recent job fit checks will appear here.
                </p>
              )}
            </Card>
          </div>

          {/* Right column: Results */}
          <div className="lg:col-span-7 space-y-6">
            {analyzing ? (
              <div className="space-y-4">
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
              </div>
            ) : needsResume ? (
              <EmptyState
                icon={FileText}
                title="Upload your resume first"
                description="Job fit compares your uploaded resume text and skills profile against the job description."
                actionLabel="Upload resume"
                actionTo="/resume"
              />
            ) : requestError && !result ? (
              <Card className="border-danger/40 space-y-3">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div className="space-y-1">
                    <h2 className="font-serif text-lg font-medium text-ink">Could not complete check</h2>
                    <p className="text-sm text-muted">{requestError}</p>
                  </div>
                </div>
              </Card>
            ) : !result ? (
              <EmptyState
                icon={Target}
                title="See how your resume aligns before applying"
                description="Paste a real job description on the left to compute keyword overlap, spot missing requirements, and get resume rephrasing suggestions grounded in what you have actually done."
              />
            ) : (
              <div className="space-y-6">
                {requestError && (
                  <Card className="border-warning/40 bg-tint-yellow/20 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                    <p className="text-sm text-ink">{requestError}</p>
                  </Card>
                )}

                {result.aiUnavailable && (
                  <Card className="flex items-start gap-3 border-warning/40">
                    <Info className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                    <div className="text-sm space-y-0.5">
                      <p className="font-medium text-ink">AI enrichment unavailable right now</p>
                      <p className="text-muted">
                        Showing your deterministic keyword match score and missing requirements below.
                      </p>
                    </div>
                  </Card>
                )}

                {result.isHistorySnapshot && (
                  <Card className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                    <p className="text-sm text-muted">
                      Viewing stored score and keyword snapshot for{' '}
                      <span className="text-ink font-medium">{result.jobTitle}</span>
                      {result.company ? ` at ${result.company}` : ''}. Run a fresh check to regenerate detailed resume suggestions.
                    </p>
                  </Card>
                )}

                {/* Match Score Header Card */}
                <Card className="bg-tint-blue">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                    <ReadinessRing value={result.matchScore} size={140} />
                    <div className="flex-1 text-center sm:text-left space-y-2">
                      <div>
                        <p className="text-xs font-medium text-muted">
                          {result.company || 'Match analysis'}
                        </p>
                        <h2 className="font-serif text-2xl font-medium text-ink leading-tight mt-0.5">
                          {result.jobTitle || 'Untitled role'}
                        </h2>
                      </div>
                      <p className="text-sm text-ink">
                        {getInterpretation(
                          result.matchScore,
                          (result.matchedKeywords?.length || 0) + (result.missingKeywords?.length || 0)
                        )}
                      </p>
                      {result.summary && (
                        <p className="text-sm text-muted leading-relaxed pt-1">{result.summary}</p>
                      )}
                      {result.scoreBreakdown && (
                        <p className="text-xs text-muted pt-1">
                          Matched {result.scoreBreakdown.matchedCount} of {result.scoreBreakdown.totalKeywords} recognized keywords
                          {' · '}Weighted overlap {result.scoreBreakdown.matchedWeight}/{result.scoreBreakdown.totalWeight}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>

                {/* Keyword Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-serif text-lg font-medium text-ink">You have</h3>
                      <Badge variant="success">
                        <Check className="w-3.5 h-3.5" strokeWidth={2} />
                        {result.matchedKeywords?.length || 0} matched
                      </Badge>
                    </div>
                    {result.matchedKeywords?.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {result.matchedKeywords.map(kw => (
                          <Badge key={kw} variant="success">
                            <Check className="w-3 h-3" strokeWidth={2} />
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted">
                        None of the extracted requirements matched your resume text or saved skills.
                      </p>
                    )}
                  </Card>

                  <Card className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-serif text-lg font-medium text-ink">Missing</h3>
                      <Badge variant="warning">
                        <XCircle className="w-3.5 h-3.5" strokeWidth={2} />
                        {result.missingKeywords?.length || 0} missing
                      </Badge>
                    </div>
                    {result.missingKeywords?.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {result.missingKeywords.map(kw => (
                          <Badge key={kw} variant="warning">
                            <XCircle className="w-3 h-3" strokeWidth={2} />
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted">
                        You covered all recognized keywords in this job description.
                      </p>
                    )}
                  </Card>
                </div>

                {/* Strengths */}
                {result.strengths?.length > 0 && (
                  <Card className="space-y-3">
                    <h3 className="font-serif text-lg font-medium text-ink">Strengths from your resume</h3>
                    <ul className="space-y-2">
                      {result.strengths.map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-ink">
                          <Check className="w-4 h-4 text-success flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}

                {/* Rephrase suggestions */}
                {result.bulletSuggestions?.length > 0 && (
                  <Card className="space-y-4">
                    <div className="space-y-1">
                      <h3 className="font-serif text-lg font-medium text-ink">
                        How to improve your resume for this job
                      </h3>
                      <p className="text-xs text-muted">
                        Rephrase or highlight relevant parts of your existing experience.
                      </p>
                    </div>
                    <div className="space-y-3">
                      {result.bulletSuggestions.map((item, idx) => (
                        <div
                          key={`${item.focus}-${idx}`}
                          className="rounded-lg border border-line bg-canvas p-4 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <p className="text-xs font-medium text-accent">{item.focus}</p>
                            <p className="text-sm text-ink leading-relaxed">{item.suggestion}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopySuggestion(item.suggestion, idx)}
                            aria-label={`Copy suggestion for ${item.focus}`}
                            className="w-11 h-11 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-ink hover:border-accent transition-colors duration-150 flex-shrink-0"
                          >
                            {copiedIndex === idx ? (
                              <Check className="w-4 h-4 text-success" strokeWidth={1.75} />
                            ) : (
                              <Copy className="w-4 h-4" strokeWidth={1.75} />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {/* Learning Plan */}
                {result.learningPlan?.length > 0 && (
                  <Card className="space-y-4">
                    <h3 className="font-serif text-lg font-medium text-ink">
                      What to learn next for the missing skills
                    </h3>
                    <div className="space-y-3">
                      {result.learningPlan.map((step, idx) => (
                        <div key={`${step.skill}-${idx}`} className="rounded-lg border border-line bg-canvas p-4 space-y-1.5">
                          <p className="text-sm font-medium text-ink">{step.skill}</p>
                          {step.why && <p className="text-sm text-muted">{step.why}</p>}
                          {step.firstStep && (
                            <p className="text-xs text-ink pt-0.5">
                              <span className="font-medium text-accent">First step:</span> {step.firstStep}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {/* Honesty disclaimer */}
                <p className="text-xs text-muted px-1">
                  Suggestions are based only on what is in your resume. Add them only if they are true.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

export default JobFit
