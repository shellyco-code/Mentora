import { useMemo } from 'react'
import { Card } from './index'

const WEEKS = 12
const DAYS = WEEKS * 7

const ActivityCalendar = ({ activityDates = [] }) => {
  const { gridWeeks, activeCount, longestStreak, last7 } = useMemo(() => {
    const activeSet = new Set(Array.isArray(activityDates) ? activityDates : [])
    const today = new Date()
    const cells = []

    for (let i = DAYS - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i))
      const iso = d.toISOString().slice(0, 10)
      cells.push({
        iso,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
        active: activeSet.has(iso)
      })
    }

    const weeks = []
    for (let w = 0; w < WEEKS; w++) {
      weeks.push(cells.slice(w * 7, w * 7 + 7))
    }

    let best = 0
    let run = 0
    cells.forEach(c => {
      run = c.active ? run + 1 : 0
      best = Math.max(best, run)
    })

    return {
      gridWeeks: weeks,
      activeCount: cells.filter(c => c.active).length,
      longestStreak: best,
      last7: cells.slice(-7).filter(c => c.active).length
    }
  }, [activityDates])

  return (
    <Card className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-medium text-ink">12-week study activity</h2>
          <p className="text-[13px] text-muted">
            {activeCount} active {activeCount === 1 ? 'day' : 'days'} recorded in the last 12 weeks
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-subtle border border-line" aria-hidden="true" />
            None
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-accent" aria-hidden="true" />
            Completed tasks
          </span>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-12">
      <div className="overflow-x-auto">
        <div className="inline-flex gap-1.5" role="grid" aria-label="12-week activity calendar">
          {gridWeeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1.5" role="row">
              {week.map(day => (
                <div
                  key={day.iso}
                  role="gridcell"
                  title={`${day.label}: ${day.active ? 'Active' : 'No completed tasks'}`}
                  aria-label={`${day.label}: ${day.active ? 'Active' : 'No completed tasks'}`}
                  className={`w-4 h-4 rounded transition-colors duration-150 ${
                    day.active ? 'bg-accent' : 'bg-subtle border border-line'
                  }`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-3 lg:flex-1 lg:max-w-md">
        {[
          { label: 'Active days', value: activeCount, helper: 'last 12 weeks' },
          { label: 'This week', value: `${last7}/7`, helper: 'days active' },
          { label: 'Longest run', value: longestStreak, helper: longestStreak === 1 ? 'day' : 'days' }
        ].map(item => (
          <div key={item.label} className="rounded-xl border border-line bg-canvas px-3.5 py-3">
            <dt className="text-xs text-muted">{item.label}</dt>
            <dd className="font-serif text-2xl font-medium text-ink mt-0.5">{item.value}</dd>
            <dd className="text-xs text-muted">{item.helper}</dd>
          </div>
        ))}
      </dl>
      </div>
    </Card>
  )
}

export default ActivityCalendar
