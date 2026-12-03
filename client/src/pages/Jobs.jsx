import { useState, useEffect, useMemo } from 'react'
import toast from 'react-hot-toast'
import { Briefcase, MapPin, Clock, Banknote, ExternalLink, Search } from 'lucide-react'
import DashboardLayout from '../components/layout/DashboardLayout'
import {
  Button,
  Card,
  Badge,
  PageHeader,
  Input,
  Select,
  EmptyState,
  CardSkeleton
} from '../components/ui'
import { jobsAPI } from '../services/api'

const Jobs = () => {
  const [jobs, setJobs] = useState([])
  const [cached, setCached] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [locationFilter, setLocationFilter] = useState('all')
  const [sortBy, setSortBy] = useState('match-desc')

  useEffect(() => {
    fetchJobs()
  }, [])

  const fetchJobs = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await jobsAPI.getRecommendations()
      setJobs(res.data.jobs || [])
      setCached(Boolean(res.data.cached))
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Failed to load job recommendations.'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const jobTypes = useMemo(() => {
    const vals = [...new Set(jobs.map(j => j.type).filter(Boolean))]
    return vals
  }, [jobs])

  const jobLocations = useMemo(() => {
    const vals = [...new Set(jobs.map(j => j.location).filter(Boolean))]
    return vals
  }, [jobs])

  const displayedJobs = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = jobs.filter(job => {
      if (typeFilter !== 'all' && job.type !== typeFilter) return false
      if (locationFilter !== 'all' && job.location !== locationFilter) return false
      if (!q) return true
      return [job.title, job.company, job.location, ...(job.matchedSkills || []), ...(job.skills || [])]
        .filter(Boolean)
        .some(field => String(field).toLowerCase().includes(q))
    })

    if (sortBy === 'match-desc') {
      filtered.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0))
    } else if (sortBy === 'match-asc') {
      filtered.sort((a, b) => (a.matchScore || 0) - (b.matchScore || 0))
    }
    return filtered
  }, [jobs, search, typeFilter, locationFilter, sortBy])

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl space-y-6">
          <CardSkeleton lines={3} />
          <CardSkeleton lines={4} />
          <CardSkeleton lines={4} />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl space-y-6">
        <PageHeader
          title="Job recommendations"
          subtitle="Roles matched by comparing your profile and resume skills against job descriptions."
        />

        {!error && jobs.length > 0 && (
          <Card padding="p-4" className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div className="sm:col-span-2 relative">
                <Input
                  label="Filter roles"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search by title, company, location, or skill"
                  className="pl-9"
                />
                <Search className="w-4 h-4 text-muted absolute left-3 top-[38px]" strokeWidth={1.75} aria-hidden="true" />
              </div>
              {jobTypes.length > 1 && (
                <Select
                  label="Job type"
                  value={typeFilter}
                  onChange={e => setTypeFilter(e.target.value)}
                >
                  <option value="all">All types</option>
                  {jobTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </Select>
              )}
              {jobLocations.length > 1 && (
                <Select
                  label="Location"
                  value={locationFilter}
                  onChange={e => setLocationFilter(e.target.value)}
                >
                  <option value="all">All locations</option>
                  {jobLocations.map(loc => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </Select>
              )}
              <Select
                label="Sort by"
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
              >
                <option value="match-desc">Highest match score</option>
                <option value="match-asc">Lowest match score</option>
                <option value="default">Original order</option>
              </Select>
            </div>
            <p className="text-xs text-muted">
              {cached
                ? 'Showing cached listings (refreshed every 6 hours) for your target role.'
                : 'Listings are fetched for your target role and cached for 6 hours.'}
            </p>
          </Card>
        )}

        {error ? (
          <Card className="text-center py-12 space-y-4">
            <h2 className="font-serif text-xl font-medium text-ink">Could not load job recommendations</h2>
            <p className="text-sm text-danger">{error}</p>
            <div>
              <Button onClick={fetchJobs}>Retry</Button>
            </div>
          </Card>
        ) : displayedJobs.length > 0 ? (
          <div className="space-y-4">
            {displayedJobs.map(job => {
              const matched = Array.isArray(job.matchedSkills) && job.matchedSkills.length > 0
                ? job.matchedSkills
                : []
              const otherSkills = matched.length === 0 && Array.isArray(job.skills) ? job.skills : []

              return (
                <Card key={job.link || `${job.title}-${job.company}`} className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-serif text-xl font-medium text-ink">{job.title}</h2>
                      <p className="text-sm text-muted mt-0.5">{job.company}</p>
                    </div>
                    <Badge variant={job.matchScore >= 75 ? 'success' : 'accent'} className="self-start flex-shrink-0">
                      {job.matchScore}% match
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {job.type}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Banknote className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {job.salary}
                    </span>
                  </div>

                  <p className="text-sm text-muted leading-relaxed">{job.description}</p>

                  {(matched.length > 0 || otherSkills.length > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-xs text-muted mr-1">
                        {matched.length > 0 ? 'Matched skills:' : 'Category:'}
                      </span>
                      {(matched.length > 0 ? matched : otherSkills).map(skill => (
                        <Badge key={skill} variant={matched.length > 0 ? 'accent' : 'neutral'}>
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="pt-2">
                    <Button
                      href={job.link || `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(job.title || 'developer')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="sm"
                    >
                      View job
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
        ) : jobs.length > 0 ? (
          <Card className="text-center py-10">
            <p className="text-sm text-muted">No job listings match &ldquo;{search}&rdquo;.</p>
          </Card>
        ) : (
          <EmptyState
            icon={Briefcase}
            title="No job recommendations yet"
            description="Set your target career and skills in your profile to get matched job listings."
            actionLabel="Go to profile"
            actionTo="/profile"
          />
        )}
      </div>
    </DashboardLayout>
  )
}

export default Jobs
