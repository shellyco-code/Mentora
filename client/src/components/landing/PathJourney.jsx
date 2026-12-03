import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import STEPS from './journeySteps'
import { useReducedMotion } from './useReducedMotion'

const JourneyScene = lazy(() => import('./JourneyScene'))

const NAV_HEIGHT = 64
const SCREENS_PER_STEP = 1 // scroll distance per step, in viewport heights

const StepCard = ({ step, mockActive, reducedMotion, className = '' }) => {
  const StepMock = step.Mock
  return (
    <div
      className={`${step.tintClass} border border-line rounded-[20px] p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center ${className}`}
    >
      <div className="lg:col-span-7 space-y-3">
        <span className="inline-flex items-center justify-center h-10 min-w-10 px-3 rounded-full bg-highlight text-highlight-fg font-serif text-lg font-medium">
          {step.number}
        </span>
        <h3 className="font-serif text-[28px] sm:text-[38px] font-medium text-ink leading-[1.1] tracking-tight">
          {step.title}
        </h3>
        <p className="text-[15px] text-muted leading-relaxed max-w-xl">{step.copy}</p>
        <ul className="space-y-1.5 pt-1 text-sm text-ink hidden sm:block">
          {step.bullets.map(bullet => (
            <li key={bullet} className="flex items-start gap-2">
              <Check className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" strokeWidth={1.75} />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="lg:col-span-5 hidden lg:block max-h-[300px] overflow-hidden">
        <StepMock active={mockActive} reducedMotion={reducedMotion} />
      </div>
    </div>
  )
}

const Heading = () => (
  <div className="max-w-2xl">
    <h2
      id="how-it-works-heading"
      className="font-serif text-[32px] sm:text-[40px] font-medium text-ink leading-tight tracking-tight"
    >
      How it works
    </h2>
    <p className="text-muted text-base mt-2 leading-relaxed">
      Four connected steps from your current PDF resume to a trackable study plan.
    </p>
  </div>
)

/** Simple stacked list, used when the user prefers reduced motion. */
const StaticSteps = () => (
  <div className="border-t border-line py-16 sm:py-24">
    <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
      <Heading />
      {STEPS.map(step => (
        <StepCard key={step.number} step={step} mockActive reducedMotion />
      ))}
    </div>
  </div>
)

const PathJourney = () => {
  const reducedMotion = useReducedMotion()
  const trackRef = useRef(null)
  const progressRef = useRef(0)
  const [active, setActive] = useState(0)
  const [seen, setSeen] = useState(() => STEPS.map((_, i) => i === 0))
  const [mountScene, setMountScene] = useState(false)

  useEffect(() => {
    const track = trackRef.current
    if (!track || typeof IntersectionObserver === 'undefined') {
      setMountScene(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMountScene(true)
          observer.disconnect()
        }
      },
      { rootMargin: '300px 0px' }
    )
    observer.observe(track)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (reducedMotion) return undefined
    const update = () => {
      const track = trackRef.current
      if (!track) return
      const rect = track.getBoundingClientRect()
      const scrollable = rect.height - (window.innerHeight - NAV_HEIGHT)
      const p = scrollable > 0 ? (NAV_HEIGHT - rect.top) / scrollable : 0
      const clamped = Math.min(1, Math.max(0, p))
      progressRef.current = clamped
      const idx = Math.min(STEPS.length - 1, Math.floor(clamped * STEPS.length))
      setActive(prev => (prev === idx ? prev : idx))
      setSeen(prev => (prev[idx] ? prev : prev.map((v, i) => v || i === idx)))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [reducedMotion])

  const goToStep = useCallback((index) => {
    const track = trackRef.current
    if (!track) return
    const top = track.getBoundingClientRect().top + window.scrollY
    const scrollable = track.offsetHeight - (window.innerHeight - NAV_HEIGHT)
    window.scrollTo({ top: top - NAV_HEIGHT + scrollable * ((index + 0.5) / STEPS.length), behavior: 'smooth' })
  }, [])

  if (reducedMotion) return <StaticSteps />

  return (
    <div
      ref={trackRef}
      className="relative border-t border-line"
      style={{ height: `${(STEPS.length + 1) * SCREENS_PER_STEP * 100}vh` }}
    >
      <div
        className="sticky overflow-hidden"
        style={{ top: NAV_HEIGHT, height: `calc(100vh - ${NAV_HEIGHT}px)` }}
      >
        {mountScene && (
          <Suspense fallback={null}>
            <JourneyScene progressRef={progressRef} className="absolute inset-0" />
          </Suspense>
        )}

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-8 flex items-start justify-between gap-6">
          <Heading />
          <nav aria-label="How it works steps" className="flex items-center gap-1 flex-shrink-0">
            {STEPS.map((step, i) => (
              <button
                key={step.number}
                type="button"
                onClick={() => goToStep(i)}
                aria-label={`Step ${step.number}: ${step.title}`}
                aria-current={i === active ? 'step' : undefined}
                className="w-11 h-11 flex items-center justify-center rounded-lg"
              >
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    i === active ? 'w-7 h-2.5 bg-highlight' : 'w-2.5 h-2.5 bg-line'
                  }`}
                />
              </button>
            ))}
          </nav>
        </div>

        <div className="absolute inset-x-0 bottom-4 sm:bottom-8 z-10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid">
            {STEPS.map((step, i) => (
              <div
                key={step.number}
                aria-hidden={i !== active}
                className={`col-start-1 row-start-1 transition-all duration-500 ease-out ${
                  i === active ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8 pointer-events-none'
                }`}
              >
                <StepCard step={step} mockActive={seen[i]} reducedMotion={false} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PathJourney
