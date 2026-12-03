import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, FileText, Briefcase, ListTodo } from 'lucide-react'
import { Badge, ProgressBar } from '../ui'
import { useReducedMotion } from './useReducedMotion'

const RevealRow = ({ children, className = '' }) => {
  const ref = useRef(null)
  const reducedMotion = useReducedMotion()
  const [visible, setVisible] = useState(reducedMotion)

  useEffect(() => {
    if (reducedMotion || visible) return
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.15 }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [reducedMotion, visible])

  return (
    <div
      ref={ref}
      className={`transition-all duration-200 ease-out ${className}`}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible || reducedMotion ? 'translateY(0)' : 'translateY(12px)'
      }}
    >
      {children}
    </div>
  )
}

const WhatYouGetSection = () => {
  return (
    <section
      aria-labelledby="what-you-get-heading"
      className="border-t border-line bg-surface py-16 sm:py-24"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="max-w-2xl pb-4">
          <h2
            id="what-you-get-heading"
            className="font-serif text-[32px] sm:text-[40px] font-medium text-ink leading-tight tracking-tight"
          >
            What you get
          </h2>
          <p className="text-muted text-base mt-2 leading-relaxed">
            Every view in the workspace is built from your saved profile, resume text, and quiz results.
          </p>
        </div>

        {/* Row 1: Skill-gap analysis */}
        <RevealRow className="py-10 border-t border-line grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-accent">
              <FileText className="w-4 h-4" strokeWidth={1.75} />
              <span>Skill-gap analysis</span>
            </div>
            <h3 className="font-serif text-2xl sm:text-[28px] font-medium text-ink leading-snug">
              Compare your resume against your target role
            </h3>
            <p className="text-[15px] text-muted leading-relaxed">
              Your resume is read and compared to your target role. You see which skills you have, estimated proficiency from your experience, and missing skills ranked 1 to 5 by importance.
            </p>
          </div>

          <div className="lg:col-span-7 bg-canvas border border-line rounded-xl p-5 space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium text-ink">React &amp; JavaScript</span>
                <span className="text-muted">84%</span>
              </div>
              <ProgressBar value={84} tone="success" label="React proficiency" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium text-ink">Node.js &amp; Express</span>
                <span className="text-muted">72%</span>
              </div>
              <ProgressBar value={72} tone="accent" label="Node.js proficiency" />
            </div>
            <div className="pt-3 border-t border-line flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted mr-1">Missing skills:</span>
              <Badge variant="warning">Docker · Importance 5/5</Badge>
              <Badge variant="warning">Automated testing · Importance 4/5</Badge>
            </div>
          </div>
        </RevealRow>

        {/* Row 2: Daily tasks */}
        <RevealRow className="py-10 border-t border-line grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1 bg-canvas border border-line rounded-xl divide-y divide-line overflow-hidden">
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" strokeWidth={1.75} />
                <span className="text-sm text-muted line-through">Review HTTP status codes and error handling</span>
              </div>
              <Badge variant="neutral">Reading</Badge>
            </div>
            <div className="p-4 flex items-center justify-between gap-3 bg-surface">
              <div className="flex items-center gap-3">
                <span className="w-4 h-4 rounded border border-line flex-shrink-0" aria-hidden="true" />
                <span className="text-sm font-medium text-ink">Write a Dockerfile for Express server</span>
              </div>
              <Badge variant="warning">Practice</Badge>
            </div>
            <div className="p-4 flex items-center justify-between gap-3 bg-surface">
              <div className="flex items-center gap-3">
                <span className="w-4 h-4 rounded border border-line flex-shrink-0" aria-hidden="true" />
                <span className="text-sm font-medium text-ink">Add unit tests for profile validator</span>
              </div>
              <Badge variant="accent">Project</Badge>
            </div>
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-accent">
              <ListTodo className="w-4 h-4" strokeWidth={1.75} />
              <span>Daily tasks</span>
            </div>
            <h3 className="font-serif text-2xl sm:text-[28px] font-medium text-ink leading-snug">
              Small daily checklists pulled from your roadmap
            </h3>
            <p className="text-[15px] text-muted leading-relaxed">
              Generate 7 focused tasks tied directly to your active roadmap phases and skill gaps. Completing tasks updates your UTC activity streak and 12-week study calendar.
            </p>
          </div>
        </RevealRow>

        {/* Row 3: Job matches */}
        <RevealRow className="py-10 border-t border-line grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-accent">
              <Briefcase className="w-4 h-4" strokeWidth={1.75} />
              <span>Job matches</span>
            </div>
            <h3 className="font-serif text-2xl sm:text-[28px] font-medium text-ink leading-snug">
              Transparent role matching without guesswork
            </h3>
            <p className="text-[15px] text-muted leading-relaxed">
              Match % is the share of your skills that appear in the job description. Listings are fetched from Adzuna for your target role and cached for 6 hours, or you can paste any job description into Job fit to see matched keywords and honest resume suggestions.
            </p>
          </div>

          <div className="lg:col-span-7 bg-canvas border border-line rounded-xl p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">Full Stack Engineer (React / Node.js)</p>
                <p className="text-xs text-muted">Bengaluru · Full-time</p>
              </div>
              <Badge variant="success">87% match</Badge>
            </div>
            <p className="text-[13px] text-muted">
              Matched skills found in description: React, Node.js, PostgreSQL
            </p>
          </div>
        </RevealRow>
      </div>
    </section>
  )
}

export default WhatYouGetSection
