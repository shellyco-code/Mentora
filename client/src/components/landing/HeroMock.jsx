import { useState, useEffect } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Badge, ProgressBar, Stat } from '../ui'
import { useReducedMotion } from './useReducedMotion'

const HeroMock = () => {
  const reducedMotion = useReducedMotion()
  const [phaseProgress, setPhaseProgress] = useState(reducedMotion ? 65 : 0)
  const [streakCount, setStreakCount] = useState(reducedMotion ? 6 : 0)
  const [thirdChecked, setThirdChecked] = useState(reducedMotion)

  useEffect(() => {
    if (reducedMotion) {
      setPhaseProgress(65)
      setStreakCount(6)
      setThirdChecked(true)
      return
    }

    const barTimer = setTimeout(() => setPhaseProgress(65), 120)
    const checkTimer = setTimeout(() => setThirdChecked(true), 2000)

    let rafId = null
    const duration = 900
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setStreakCount(Math.round(eased * 6))
      if (t < 1) rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)

    return () => {
      clearTimeout(barTimer)
      clearTimeout(checkTimer)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [reducedMotion])

  const completedCount = thirdChecked ? 3 : 2

  return (
    <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-line">
        <div>
          <p className="text-xs text-muted">Target role</p>
          <p className="text-sm font-semibold text-ink">Full Stack Developer</p>
        </div>
        <Badge variant="accent">Week 3 of 12</Badge>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Skill score" value="78%" />
        <Stat label="Current streak" value={`${streakCount} days`} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-ink">Today&apos;s plan</span>
          <span className="text-muted">{completedCount} of 3 completed</span>
        </div>
        <div className="space-y-1.5 text-[13px]">
          <div className="flex items-center gap-2.5 p-2.5 rounded-lg border border-line bg-canvas">
            <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" strokeWidth={1.75} />
            <span className="text-muted line-through">Review REST API error codes</span>
          </div>
          <div className="flex items-center gap-2.5 p-2.5 rounded-lg border border-line bg-canvas">
            <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" strokeWidth={1.75} />
            <span className="text-muted line-through">Write PostgreSQL index notes</span>
          </div>
          <div className={`flex items-center gap-2.5 p-2.5 rounded-lg border border-line transition-colors duration-200 ${thirdChecked ? 'bg-canvas' : 'bg-surface'}`}>
            {thirdChecked ? (
              <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" strokeWidth={1.75} />
            ) : (
              <span className="w-4 h-4 rounded border border-line flex-shrink-0" aria-hidden="true" />
            )}
            <span className={thirdChecked ? 'text-muted line-through transition-colors duration-200' : 'text-ink'}>
              Containerize sample service with Docker
            </span>
          </div>
        </div>
      </div>

      <div className="pt-2 border-t border-line space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-muted">Phase 1: Backend foundations</span>
          <span className="font-medium text-ink">{phaseProgress}%</span>
        </div>
        <ProgressBar value={phaseProgress} label="Phase 1 progress" />
      </div>
    </div>
  )
}

export default HeroMock
