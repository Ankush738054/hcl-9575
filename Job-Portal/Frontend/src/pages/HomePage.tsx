// Shows a real-data job search hero and the latest backend job listings.
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Sparkles } from 'lucide-react'
import { searchJobs } from '../api/jobs'
import { JobCard } from '../components/jobs/JobCard'
import { JobSearchBar, type JobSearchValues } from '../components/jobs/JobSearchBar'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { toApiError } from '../api/client'
import type { JobSearchParams } from '../types/job'

const quickSearches = [
  { label: 'Remote', params: { location: 'Remote' } },
  { label: 'Java', params: { keyword: 'Java' } },
  { label: 'Frontend', params: { keyword: 'Frontend' } },
  { label: 'Internship', params: { jobType: 'INTERNSHIP' as const } },
]

function getJobsPath(params: JobSearchParams): string {
  const query = new URLSearchParams()

  if (params.keyword?.trim()) query.set('keyword', params.keyword.trim())
  if (params.location?.trim()) query.set('location', params.location.trim())
  if (params.jobType) query.set('jobType', params.jobType)

  const queryString = query.toString()
  return `/jobs${queryString ? `?${queryString}` : ''}`
}

export default function HomePage() {
  const navigate = useNavigate()
  const [jobs, setJobs] = useState<Awaited<ReturnType<typeof searchJobs>>['content']>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setIsLoading(true)
    setErrorMessage('')

    searchJobs(
      { page: 0, size: 6, sort: 'createdAt,desc' },
      controller.signal,
    )
      .then((result) => {
        if (active) setJobs(result.content)
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setErrorMessage(toApiError(error).message)
        }
      })
      .finally(() => {
        if (active && !controller.signal.aborted) setIsLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [retryCount])

  function handleSearch(values: JobSearchValues) {
    navigate(getJobsPath({ keyword: values.query, location: values.location }))
  }

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-border bg-surface">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full text-dot opacity-30"
        >
          <defs>
            <pattern
              id="home-dot-grid"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="1" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#home-dot-grid)" />
        </svg>
        <PageContainer className="relative py-16 sm:py-24">
          <div className="mx-auto max-w-4xl text-center">
            <p className="mb-5 inline-flex items-center gap-2 rounded-pill border border-border bg-page px-4 py-2 text-sm font-semibold text-muted">
              <Sparkles aria-hidden="true" size={16} className="text-accent-text" />
              A clearer path to your next opportunity
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-text sm:text-6xl">
              Find work that{' '}
              <span className="text-accent-text">moves</span> you forward.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-muted sm:text-lg">
              Search real openings from teams looking for their next great hire.
            </p>
          </div>

          <div className="mx-auto mt-10 max-w-4xl">
            <JobSearchBar onSearch={handleSearch} />
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <span className="text-sm font-semibold text-muted">
                Popular searches
              </span>
              {quickSearches.map(({ label, params }) => (
                <Link
                  key={label}
                  to={getJobsPath(params)}
                  className="rounded-pill border border-border bg-surface px-4 py-2 text-sm font-medium text-text transition-colors hover:border-accent hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </PageContainer>
      </section>

      <PageContainer className="py-14 sm:py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
              Fresh opportunities
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-text">
              Latest jobs
            </h2>
          </div>
          <Button type="button" variant="secondary" onClick={() => navigate('/jobs')}>
            View all jobs
          </Button>
        </div>

        {errorMessage ? (
          <div className="space-y-4">
            <ErrorMessage message={errorMessage} title="Could not load jobs" />
            <Button type="button" onClick={() => setRetryCount((count) => count + 1)}>
              Retry
            </Button>
          </div>
        ) : isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : jobs.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Search aria-hidden="true" size={20} />}
            title="No jobs posted yet"
            text="New openings will show up here as soon as they are available."
          />
        )}
      </PageContainer>
    </>
  )
}
