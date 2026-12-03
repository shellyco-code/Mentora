import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Map, RefreshCw, Check, ExternalLink } from 'lucide-react'
import DashboardLayout from '../components/layout/DashboardLayout'
import {
  Button,
  Card,
  Badge,
  ProgressBar,
  PageHeader,
  EmptyState,
  CardSkeleton
} from '../components/ui'
import { roadmapAPI } from '../services/api'

const Roadmap = () => {
  const [roadmap, setRoadmap] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    fetchRoadmap()
  }, [])

  const fetchRoadmap = async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const res = await roadmapAPI.get()
      setRoadmap(res.data)
    } catch (err) {
      if (err.response?.status !== 404) {
        const msg = err.response?.data?.error || err.message || 'Could not load roadmap.'
        setLoadError(msg)
        toast.error(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async () => {
    setGenerating(true)
    setError(null)
    try {
      const res = await roadmapAPI.generate()
      setRoadmap(res.data)
      if (!res.data?.isFallback) {
        toast.success('Roadmap generated.')
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to generate roadmap. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setGenerating(false)
    }
  }

  const handleToggleTask = async (phaseIndex, taskIndex, completed) => {
    if (roadmap?.isFallback) {
      toast.error('Sample plan tasks cannot be saved. Regenerate once AI is available.')
      return
    }

    const previousRoadmap = roadmap
    setRoadmap(prev => {
      if (!prev || !Array.isArray(prev.phases)) return prev
      const phases = prev.phases.map((phase, pi) =>
        pi !== phaseIndex
          ? phase
          : {
              ...phase,
              tasks: (phase.tasks || []).map((t, ti) =>
                ti === taskIndex ? { ...t, completed } : t
              )
            }
      )
      return { ...prev, phases }
    })

    try {
      const res = await roadmapAPI.updateTask(phaseIndex, taskIndex, completed)
      if (res?.data?.phases) {
        setRoadmap(res.data)
      }
    } catch (err) {
      setRoadmap(previousRoadmap)
      toast.error(err.response?.data?.error || 'Failed to update roadmap task.')
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl space-y-6">
          <CardSkeleton lines={2} />
          <CardSkeleton lines={5} />
          <CardSkeleton lines={5} />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl space-y-6">
        <PageHeader
          title="Career roadmap"
          subtitle="A phased learning path built around your target role and skill gaps."
          actions={
            <Button onClick={handleGenerate} loading={generating} size="sm">
              {!generating && <RefreshCw className="w-4 h-4" strokeWidth={1.75} />}
              {generating ? 'Generating...' : roadmap ? 'Regenerate' : 'Generate roadmap'}
            </Button>
          }
        />

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-danger/10 border border-danger/25 text-danger text-sm">
            {error}
          </div>
        )}

        {roadmap?.isFallback && (
          <div className="p-3.5 rounded-xl bg-warning/10 border border-warning/25 text-warning text-sm">
            Sample plan: AI unavailable. This preview was not saved — click Regenerate to try again.
          </div>
        )}

        {!roadmap && loadError ? (
          <Card className="text-center py-12 space-y-4">
            <h2 className="font-serif text-xl font-medium text-ink">Could not load roadmap</h2>
            <p className="text-sm text-danger">{loadError}</p>
            <div>
              <Button onClick={fetchRoadmap}>Retry</Button>
            </div>
          </Card>
        ) : !roadmap ? (
          <EmptyState
            icon={Map}
            title="No roadmap yet"
            description="Generate your career roadmap based on your target role, resume analysis, and quiz score."
            actionLabel={generating ? 'Generating...' : 'Generate roadmap'}
            onAction={handleGenerate}
          />
        ) : (
          <div className="space-y-6">
            {(() => {
              const allTasks = (roadmap.phases || []).flatMap(p => (Array.isArray(p.tasks) ? p.tasks : []))
              const completedAll = allTasks.filter(t => t.completed).length
              const overallPct = allTasks.length > 0 ? Math.round((completedAll / allTasks.length) * 100) : 0
              return (
                <Card className="reveal space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <h2 className="font-serif text-2xl font-medium text-ink">{roadmap.title}</h2>
                      <p className="text-[15px] text-muted leading-relaxed">{roadmap.description}</p>
                    </div>
                    <Badge variant={overallPct === 100 ? 'success' : 'accent'} className="self-start flex-shrink-0">
                      {completedAll}/{allTasks.length} tasks ({overallPct}%)
                    </Badge>
                  </div>

                  <ProgressBar
                    value={overallPct}
                    tone={overallPct === 100 ? 'success' : 'accent'}
                    label="Overall roadmap completion"
                  />

                  {Array.isArray(roadmap.phases) && roadmap.phases.length > 0 && (
                    <nav aria-label="Roadmap phases" className="flex flex-wrap gap-2 pt-1">
                      {roadmap.phases.map((p, idx) => {
                        const pTasks = Array.isArray(p.tasks) ? p.tasks : []
                        const pDone = pTasks.length > 0 && pTasks.every(t => t.completed)
                        return (
                          <a
                            key={`${p.title}-${idx}`}
                            href={`#roadmap-phase-${idx}`}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg border text-xs font-medium transition-colors duration-150 ${
                              pDone
                                ? 'bg-success/10 border-success/30 text-success'
                                : 'bg-canvas border-line text-muted hover:text-ink hover:border-accent'
                            }`}
                          >
                            {pDone && <Check className="w-3.5 h-3.5" strokeWidth={2} />}
                            <span>Phase {idx + 1}: {p.title}</span>
                          </a>
                        )
                      })}
                    </nav>
                  )}
                </Card>
              )
            })()}

            {/* Vertical Timeline */}
            <div className="space-y-6">
              {roadmap.phases?.map((phase, pi) => {
                const tasks = Array.isArray(phase.tasks) ? phase.tasks : []
                const completedCount = tasks.filter(t => t.completed).length
                const phaseProgress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0

                return (
                  <div
                    key={`${phase.title}-${pi}`}
                    id={`roadmap-phase-${pi}`}
                    className="scroll-mt-20 flex gap-4 reveal"
                    style={{ '--i': pi + 1 }}
                  >
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-9 h-9 rounded-full border flex items-center justify-center text-sm font-medium flex-shrink-0 ${
                          phaseProgress === 100
                            ? 'bg-success/10 border-success/40 text-success'
                            : 'bg-surface border-line text-ink'
                        }`}
                      >
                        {pi + 1}
                      </div>
                      {pi < roadmap.phases.length - 1 && (
                        <div className="w-px flex-1 bg-line my-2" aria-hidden="true" />
                      )}
                    </div>

                    <Card className="flex-1 min-w-0 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-serif text-xl font-medium text-ink">{phase.title}</h3>
                          {phase.duration && <Badge variant="neutral">{phase.duration}</Badge>}
                        </div>
                        <span className="text-xs font-medium text-muted">
                          {completedCount}/{tasks.length} completed ({phaseProgress}%)
                        </span>
                      </div>

                      <ProgressBar
                        value={phaseProgress}
                        tone={phaseProgress === 100 ? 'success' : 'accent'}
                        label={`${phase.title} completion`}
                      />

                      <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-canvas">
                        {tasks.map((task, ti) => (
                          <div key={`${phase.title}-${task.title}-${ti}`} className="p-4 flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => handleToggleTask(pi, ti, !task.completed)}
                              aria-label={`Mark ${task.title} as ${task.completed ? 'incomplete' : 'complete'}`}
                              aria-pressed={Boolean(task.completed)}
                              className="w-11 h-11 -m-2.5 flex items-center justify-center flex-shrink-0 rounded-lg"
                            >
                              <span
                                className={`w-6 h-6 rounded border flex items-center justify-center transition-colors duration-150 ${
                                  task.completed
                                    ? 'bg-accent border-accent text-accent-fg'
                                    : 'bg-surface border-line hover:border-accent'
                                }`}
                              >
                                {task.completed && <Check className="w-3.5 h-3.5" strokeWidth={2} />}
                              </span>
                            </button>

                            <div className="min-w-0 flex-1 space-y-1.5">
                              <p className={`text-sm font-medium ${task.completed ? 'line-through text-muted' : 'text-ink'}`}>
                                {task.title}
                              </p>
                              {task.description && (
                                <p className="text-[13px] text-muted leading-relaxed">{task.description}</p>
                              )}
                              {task.resources?.length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {task.resources.map((r, ri) => {
                                    const isObj = typeof r === 'object' && r !== null
                                    const label = isObj ? r.name : r
                                    const url = isObj
                                      ? r.url
                                      : `https://www.google.com/search?q=${encodeURIComponent(`${r} tutorial`)}`
                                    return (
                                      <a
                                        key={`${label}-${ri}`}
                                        href={url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-surface border border-line text-accent hover:bg-subtle transition-colors duration-150"
                                      >
                                        <span>{label}</span>
                                        <ExternalLink className="w-3 h-3 flex-shrink-0" strokeWidth={1.75} />
                                      </a>
                                    )
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}

export default Roadmap
