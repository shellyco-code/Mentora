import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  Check,
  RefreshCw,
  BookOpen,
  Code2,
  FolderKanban,
  FileText,
  Clock,
  Calendar,
  ListTodo
} from 'lucide-react'
import DashboardLayout from '../components/layout/DashboardLayout'
import ActivityCalendar from '../components/ui/ActivityCalendar'
import {
  Button,
  Card,
  Badge,
  ProgressBar,
  Stat,
  PageHeader,
  Tabs,
  EmptyState,
  CardSkeleton
} from '../components/ui'
import { progressAPI } from '../services/api'

const FILTERS = ['All tasks', 'Pending', 'Completed', 'Learning', 'Practice', 'Project', 'Reading']

const PRIORITY_VARIANT = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral'
}

const TYPE_ICON = {
  Learning: BookOpen,
  Practice: Code2,
  Project: FolderKanban,
  Reading: FileText
}

const Progress = () => {
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)
  const [activeFilter, setActiveFilter] = useState('All tasks')

  useEffect(() => {
    fetchProgress()
  }, [])

  const fetchProgress = async () => {
    setError(null)
    try {
      const res = await progressAPI.get()
      setProgress(res.data)
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Failed to load progress.'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async () => {
    if (tasks.length > 0) {
      const confirmed = window.confirm('Replace your current daily tasks with a newly generated set?')
      if (!confirmed) return
    }
    setGenerating(true)
    setError(null)
    try {
      const res = await progressAPI.generate()
      setProgress(res.data)
      if (!res.data?.isFallback) {
        toast.success('Daily tasks generated.')
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to generate tasks. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setGenerating(false)
    }
  }

  const handleToggle = async (taskId, completed) => {
    if (progress?.isFallback) {
      toast.error('Sample plan tasks cannot be saved. Click Generate tasks once AI is available.')
      return
    }

    const previousProgress = progress

    setProgress(prev => {
      if (!prev || !Array.isArray(prev.dailyTasks)) return prev
      const updatedTasks = prev.dailyTasks.map(t => (t.id === taskId ? { ...t, completed } : t))
      const completedCount = updatedTasks.filter(t => t.completed).length
      const overallProgress = updatedTasks.length > 0
        ? Math.round((completedCount / updatedTasks.length) * 100)
        : 0
      return {
        ...prev,
        dailyTasks: updatedTasks,
        completedTasks: completedCount,
        overallProgress
      }
    })

    try {
      const res = await progressAPI.update(taskId, completed)
      if (res?.data && Array.isArray(res.data.dailyTasks)) {
        setProgress(res.data)
      }
    } catch (err) {
      setProgress(previousProgress)
      toast.error(err.response?.data?.error || 'Failed to update task progress.')
    }
  }

  const tasks = progress?.dailyTasks || []

  const filteredTasks = tasks.filter(t => {
    if (activeFilter === 'All tasks') return true
    if (activeFilter === 'Completed') return t.completed
    if (activeFilter === 'Pending') return !t.completed
    return t.type === activeFilter
  })

  const completedCount = tasks.filter(t => t.completed).length
  const overallProgress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl space-y-6">
          <CardSkeleton lines={2} />
          <CardSkeleton lines={4} />
          <CardSkeleton lines={5} />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl space-y-6">
        <PageHeader
          title="Daily tasks"
          subtitle="Manage your study checklist and track active days over time."
          actions={
            <Button onClick={handleGenerate} loading={generating} size="sm">
              {!generating && <RefreshCw className="w-4 h-4" strokeWidth={1.75} />}
              {generating ? 'Generating...' : 'Generate tasks'}
            </Button>
          }
        />

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-danger/10 border border-danger/25 text-danger text-sm flex items-center justify-between gap-3">
            <span>{error}</span>
            <Button variant="secondary" size="sm" onClick={fetchProgress}>
              Retry
            </Button>
          </div>
        )}

        {progress?.isFallback && (
          <div className="p-3.5 rounded-xl bg-warning/10 border border-warning/25 text-warning text-sm">
            Sample plan: AI unavailable. This preview was not saved — click Generate tasks to try again.
          </div>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="space-y-2">
            <p className="text-[13px] text-muted font-medium">Completion</p>
            <p className="text-2xl font-serif font-medium text-ink">{overallProgress}%</p>
            <ProgressBar value={overallProgress} label="Daily task completion" />
          </Card>
          <Stat label="Completed" value={`${completedCount} / ${tasks.length}`} />
          <Stat label="Total tasks" value={tasks.length} />
          <Stat label="Current streak" value={`${progress?.streak || 0} ${(progress?.streak || 0) === 1 ? 'day' : 'days'}`} />
        </div>

        {/* 12-week Activity Calendar */}
        <ActivityCalendar activityDates={progress?.activityDates || []} />

        {/* Tasks Card */}
        <Card className="space-y-5">
          <Tabs items={FILTERS} value={activeFilter} onChange={setActiveFilter} />

          {filteredTasks.length > 0 ? (
            <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-canvas">
              {filteredTasks.map(task => {
                const Icon = TYPE_ICON[task.type] || BookOpen
                return (
                  <div
                    key={task.id}
                    className="p-4 flex items-start gap-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggle(task.id, !task.completed)}
                      aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'completed'}`}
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

                    <div className="flex-1 min-w-0 space-y-1">
                      <p className={`text-sm font-medium ${task.completed ? 'line-through text-muted' : 'text-ink'}`}>
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="text-[13px] text-muted leading-relaxed">{task.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted pt-1">
                        <span className="inline-flex items-center gap-1">
                          <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {task.type}
                        </span>
                        {task.duration && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                            {task.duration}
                          </span>
                        )}
                        {progress?.generatedAt && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} />
                            {new Date(progress.generatedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>

                    {task.priority && (
                      <Badge variant={PRIORITY_VARIANT[task.priority] || 'neutral'} className="flex-shrink-0">
                        {task.priority}
                      </Badge>
                    )}
                  </div>
                )
              })}
            </div>
          ) : tasks.length === 0 ? (
            <EmptyState
              icon={ListTodo}
              title="No daily tasks yet"
              description="Generate daily tasks drawn from your active roadmap and skill gaps."
              actionLabel={generating ? 'Generating...' : 'Generate daily tasks'}
              onAction={handleGenerate}
              className="border-0 py-8"
            />
          ) : (
            <p className="text-sm text-muted text-center py-8">No tasks match this filter.</p>
          )}
        </Card>
      </div>
    </DashboardLayout>
  )
}

export default Progress
