import { useEffect, useState } from 'react'
import { useReducedMotion } from '../landing/useReducedMotion'

/** Animates a number from 0 to `value` once; returns the final value immediately for reduced motion. */
export const useCountUp = (value, duration = 900) => {
  const reduced = useReducedMotion()
  const [display, setDisplay] = useState(reduced ? value : 0)

  useEffect(() => {
    if (reduced) {
      setDisplay(value)
      return undefined
    }
    let raf
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      setDisplay(Math.round((1 - Math.pow(1 - t, 3)) * value))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration, reduced])

  return display
}
