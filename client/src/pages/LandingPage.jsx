import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Sun, Moon } from 'lucide-react'
import MentoraLogo from '../components/MentoraLogo'
import { Button } from '../components/ui'
import { useTheme } from '../context/ThemeContext'
import HeroMock from '../components/landing/HeroMock'
import WhatYouGetSection from '../components/landing/WhatYouGetSection'

const PathJourney = lazy(() => import('../components/landing/PathJourney'))
const WaveBackground = lazy(() => import('../components/landing/WaveBackground'))

const TOOLS = ['React', 'Node.js', 'Firebase', 'Groq', 'Adzuna', 'YouTube']

const FACTS = [
  {
    title: 'Quizzes are graded on the server',
    description: 'Quiz sessions store answer keys in Firestore and grade submissions by question ID on the backend.'
  },
  {
    title: 'Your resume is stored privately and linked for 7 days',
    description: 'Uploaded PDFs are saved in private Firebase Storage with short-lived signed links generated on demand.'
  },
  {
    title: 'Job listings come from Adzuna, videos from YouTube',
    description: 'Job searches query Adzuna for your target role and learning picks fetch YouTube Data API results with caching.'
  }
]

const LandingPage = () => {
  const { theme, toggleTheme } = useTheme()
  const ctaRef = useRef(null)
  const [mountCtaWaves, setMountCtaWaves] = useState(false)

  useEffect(() => {
    const el = ctaRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setMountCtaWaves(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMountCtaWaves(true)
          observer.disconnect()
        }
      },
      { rootMargin: '300px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-accent focus:text-accent-fg focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>
      {/* Sticky Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 text-ink">
            <MentoraLogo className="h-6 w-6 text-accent" />
            <span className="font-serif text-xl font-medium tracking-tight">Mentora</span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-4" aria-label="Landing navigation">
            <a
              href="#how-it-works"
              className="hidden sm:inline-flex items-center px-3 py-2 text-sm text-muted hover:text-ink transition-colors duration-150"
            >
              How it works
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-11 h-11 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-subtle transition-colors duration-150"
            >
              {theme === 'dark' ? (
                <Sun className="w-[18px] h-[18px]" strokeWidth={1.75} />
              ) : (
                <Moon className="w-[18px] h-[18px]" strokeWidth={1.75} />
              )}
            </button>
            <Button to="/login" variant="ghost" size="sm">
              Log in
            </Button>
            <Button to="/signup" variant="primary" size="sm">
              Get started
            </Button>
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {/* Section 1: Hero */}
        <section className="relative overflow-hidden min-h-[calc(100vh-4rem)] flex items-start lg:items-center">
          <Suspense fallback={null}>
            <WaveBackground className="absolute inset-x-0 bottom-0 h-[54%] [mask-image:linear-gradient(to_bottom,transparent,black_40%)]" />
          </Suspense>
          <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-20 sm:pt-12 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h1 className="font-serif text-[38px] sm:text-[56px] lg:text-[68px] font-medium text-ink leading-[1.06] tracking-tight min-h-[122px] sm:min-h-0">
                Upload your resume. Get a <span className="marker whitespace-nowrap">12-week plan.</span>
              </h1>
              <p className="text-base sm:text-[17px] text-muted leading-relaxed max-w-xl">
                Compare your current skills against your target role, benchmark what you know with a short quiz, and follow a structured weekly roadmap.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button to="/signup" size="lg">
                  Get started
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Button>
                <Button href="#how-it-works" variant="secondary" size="lg">
                  See how it works
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroMock />
            </div>
          </div>
        </section>

        {/* Section 2: How it works (Stacking Cards) */}
        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="scroll-mt-16"
        >
          <Suspense fallback={<div className="min-h-[800px] border-t border-line" aria-hidden="true" />}>
            <PathJourney />
          </Suspense>
        </section>

        {/* Section 3: What you get */}
        <WhatYouGetSection />

        {/* Section 4: Proof without lies + Marquee */}
        <section className="border-t border-line py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
            <div className="max-w-2xl">
              <h2 className="font-serif text-[28px] sm:text-[34px] font-medium text-ink leading-tight tracking-tight">
                Built to be verifiable
              </h2>
              <p className="text-muted text-[15px] mt-2">
                Plain facts about how data, scoring, and external integrations work in Mentora.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {FACTS.map(fact => (
                <div key={fact.title} className="pt-5 border-t border-line space-y-2">
                  <h3 className="font-serif text-lg font-medium text-ink leading-snug">{fact.title}</h3>
                  <p className="text-sm text-muted leading-relaxed">{fact.description}</p>
                </div>
              ))}
            </div>

            {/* Tools Marquee */}
            <div className="pt-6 border-t border-line space-y-3">
              <p className="text-xs text-muted">Powered by</p>
              <div className="marquee-wrap overflow-hidden" aria-label="Tools used by Mentora">
                <div className="marquee-track gap-8 sm:gap-12 items-center py-2">
                  {TOOLS.map(tool => (
                    <span
                      key={tool}
                      className="font-serif text-lg sm:text-xl font-medium text-muted whitespace-nowrap px-2"
                    >
                      {tool}
                    </span>
                  ))}
                  {TOOLS.map(tool => (
                    <span
                      key={`${tool}-dup`}
                      aria-hidden="true"
                      className="font-serif text-lg sm:text-xl font-medium text-muted whitespace-nowrap px-2 hidden motion-safe:inline-block"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Final CTA */}
        <section ref={ctaRef} className="relative overflow-hidden border-t border-line bg-surface pt-20 pb-44 sm:pt-28 sm:pb-64">
          {mountCtaWaves && (
            <Suspense fallback={null}>
              <WaveBackground amplitude={0.45} className="absolute inset-x-0 bottom-0 h-[62%] [mask-image:linear-gradient(to_bottom,transparent,black_45%)]" />
            </Suspense>
          )}
          <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-6">
            <h2 className="font-serif text-[32px] sm:text-[42px] font-medium text-ink leading-tight tracking-tight">
              Start with your resume today.
            </h2>
            <div>
              <Button to="/signup" size="lg">
                Get started
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-canvas py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted">
          <div className="flex items-center gap-2">
            <MentoraLogo className="h-5 w-5 text-accent" />
            <span>Mentora · Built by &lt;my name&gt;</span>
          </div>
          <a
            href="https://github.com/shellyco-code/Mentora"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted hover:text-ink underline underline-offset-4 transition-colors duration-150"
          >
            GitHub repository
          </a>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
