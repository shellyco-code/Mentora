import { useEffect, useState } from 'react'
import { useCountUp } from './useCountUp'

const RADIUS = 54
const CIRC = 2 * Math.PI * RADIUS

const ReadinessRing = ({ value = 0, size = 150 }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))
  const [filled, setFilled] = useState(false)
  const shown = useCountUp(clamped)

  useEffect(() => {
    const id = requestAnimationFrame(() => setFilled(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <div
      className="relative flex-shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Career readiness ${clamped} percent`}
    >
      <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
        <circle cx="64" cy="64" r={RADIUS} fill="none" stroke="rgb(var(--bg-surface))" strokeWidth="10" />
        <circle
          cx="64"
          cy="64"
          r={RADIUS}
          fill="none"
          stroke="rgb(var(--accent))"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={filled ? CIRC * (1 - clamped / 100) : CIRC}
          style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
        {clamped > 0 && (
          <circle
            cx="64"
            cy="10"
            r="4"
            fill="rgb(var(--highlight))"
            style={{
              transformOrigin: '64px 64px',
              transform: `rotate(${filled ? clamped * 3.6 : 0}deg)`,
              transition: 'transform 1.1s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-serif text-4xl font-medium text-ink leading-none">{shown}</span>
        <span className="text-xs text-muted mt-1">out of 100</span>
      </div>
    </div>
  )
}

export default ReadinessRing
