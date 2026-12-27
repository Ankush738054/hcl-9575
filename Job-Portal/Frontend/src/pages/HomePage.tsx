// Renders the RozgarHub landing page with real backend jobs, bento grid, and Resume AI section.
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CheckCircle2,
  MapPin,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toApiError } from '../api/client'
import { searchJobs } from '../api/jobs'
import { JobSearchBar, type JobSearchValues } from '../components/jobs/JobSearchBar'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { CompanyAvatar } from '../components/ui/CompanyAvatar'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { useAuth } from '../context/AuthContext'
import type { JobResponse, JobSearchParams } from '../types/job'
import { formatSalary } from '../utils/formatSalary'
import { splitSkills } from '../utils/splitSkills'
import { timeAgo } from '../utils/timeAgo'

const quickSearches: Array<{ label: string; params: JobSearchParams }> = [
  { label: 'Remote', params: { location: 'Remote' } },
  { label: 'Java', params: { keyword: 'Java' } },
  { label: 'Frontend', params: { keyword: 'Frontend' } },
  { label: 'Full-time', params: { jobType: 'FULL_TIME' } },
  { label: 'Internship', params: { jobType: 'INTERNSHIP' } },
]

const fallbackMarqueeItems = [
  'Full-time Roles',
  'Remote First',
  'Engineering',
  'Design & Product',
  'Internships',
  'Contract Gigs',
]

function getJobsPath(params: JobSearchParams): string {
  const query = new URLSearchParams()

  if (params.keyword?.trim()) query.set('keyword', params.keyword.trim())
  if (params.location?.trim()) query.set('location', params.location.trim())
  if (params.jobType) query.set('jobType', params.jobType)

  const queryString = query.toString()
  return `/jobs${queryString ? `?${queryString}` : ''}`
}

function formatJobType(jobType: JobResponse['jobType']): string {
  return jobType
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('-')
}

function BentoJobCard({
  job,
  featured = false,
  pink = false,
  wide = false,
}: {
  job: JobResponse
  featured?: boolean
  pink?: boolean
  wide?: boolean
}) {
  const skills = splitSkills(job.skillsRequired)
  const salary = formatSalary(job.salaryMin, job.salaryMax)

  if (featured) {
    return (
      <Link
        to={`/jobs/${job.id}`}
        className="group flex h-full flex-col justify-between rounded-[26px] bg-accent p-7 text-accent-fg shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-float sm:p-8"
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <span className="inline-grid size-12 shrink-0 place-items-center rounded-[14px] bg-white/18 text-sm font-extrabold text-white backdrop-blur-sm">
              {job.companyName.trim().slice(0, 2).toUpperCase() || 'RH'}
            </span>
            <span className="rounded-pill bg-white px-3.5 py-1.5 text-[11px] font-bold text-[#15141C]">
              Featured · {timeAgo(job.createdAt)}
            </span>
          </div>

          <h3 className="mt-7 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
            {job.title}
          </h3>
          <p className="mt-1.5 text-sm font-semibold text-white/80">
            {job.companyName} · {job.location}
          </p>
          <p className="mt-4 line-clamp-3 text-sm leading-6 text-white/85">
            {job.description}
          </p>

          {skills.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5">
              {skills.slice(0, 4).map((skill) => (
                <span
                  key={skill}
                  className="rounded-pill bg-white/16 px-3 py-1 text-xs font-bold text-white"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-t border-white/20 pt-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/75">
              Salary
            </p>
            <p className="mt-1 text-xl font-extrabold tracking-tight text-white">{salary}</p>
          </div>
          <span className="inline-flex h-11 items-center gap-1.5 rounded-pill bg-white px-5 text-sm font-extrabold text-[#15141C] transition-transform group-hover:translate-x-0.5">
            Apply now
            <ArrowUpRight aria-hidden="true" size={16} />
          </span>
        </div>
      </Link>
    )
  }

  if (wide) {
    return (
      <Link
        to={`/jobs/${job.id}`}
        className="group flex flex-col justify-between gap-4 rounded-[22px] border border-border bg-surface p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-text/30 hover:shadow-soft sm:flex-row sm:items-center sm:p-6"
      >
        <div className="flex min-w-0 items-center gap-4">
          <CompanyAvatar
            companyName={job.companyName}
            logoUrl={job.companyLogoUrl}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-extrabold tracking-tight text-text group-hover:text-accent-text">
                {job.title}
              </h3>
              <span className="text-[11px] font-medium text-muted">
                {timeAgo(job.createdAt)}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs font-medium text-muted">
              {job.companyName} · {job.location} · {formatJobType(job.jobType)}
            </p>
            {skills.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {skills.slice(0, 3).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-pill bg-surface-muted px-2.5 py-0.5 text-[11px] font-semibold text-text"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
          <span className="text-sm font-extrabold tracking-tight text-text">
            {salary}
          </span>
          <span className="inline-grid size-9 shrink-0 place-items-center rounded-pill bg-ink text-page transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 dark:bg-accent dark:text-accent-fg">
            <ArrowUpRight aria-hidden="true" size={16} />
          </span>
        </div>
      </Link>
    )
  }

  return (
    <Link
      to={`/jobs/${job.id}`}
      className={`group flex h-full flex-col justify-between rounded-[22px] p-6 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-soft ${
        pink
          ? 'bg-pink text-pink-ink'
          : 'border border-border bg-surface text-text hover:border-text/30'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          {pink ? (
            <span className="inline-grid size-11 shrink-0 place-items-center rounded-[13px] bg-white text-xs font-extrabold text-pink-ink">
              {job.companyName.trim().slice(0, 2).toUpperCase() || 'RH'}
            </span>
          ) : (
            <CompanyAvatar
              companyName={job.companyName}
              logoUrl={job.companyLogoUrl}
              size="sm"
            />
          )}
          <span
            className={`text-[11px] font-semibold ${
              pink ? 'text-pink-ink/75' : 'text-muted'
            }`}
          >
            {timeAgo(job.createdAt)}
          </span>
        </div>

        <h3
          className={`mt-4 line-clamp-2 text-lg font-extrabold leading-snug tracking-tight ${
            pink ? 'text-pink-ink' : 'text-text group-hover:text-accent-text'
          }`}
        >
          {job.title}
        </h3>
        <p
          className={`mt-1 truncate text-xs font-semibold ${
            pink ? 'text-pink-ink/75' : 'text-muted'
          }`}
        >
          {job.companyName}
        </p>

        <p
          className={`mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium ${
            pink ? 'text-pink-ink/80' : 'text-muted'
          }`}
        >
          <MapPin aria-hidden="true" size={12} />
          {job.location} · {formatJobType(job.jobType)}
        </p>

        {skills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {skills.slice(0, 2).map((skill) => (
              <span
                key={skill}
                className={`rounded-pill px-2.5 py-0.5 text-[11px] font-bold ${
                  pink
                    ? 'bg-white/80 text-pink-ink'
                    : 'bg-surface-muted/85 text-text'
                }`}
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 flex items-end justify-between gap-3">
        <div>
          <p
            className={`text-[10px] font-bold uppercase tracking-wider ${
              pink ? 'text-pink-ink/65' : 'text-muted'
            }`}
          >
            Salary
          </p>
          <p className="mt-0.5 text-sm font-extrabold tracking-tight">
            {salary}
          </p>
        </div>
        <span
          className={`inline-grid size-9 shrink-0 place-items-center rounded-pill transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${
            pink
              ? 'bg-pink-ink text-white'
              : 'bg-ink text-page dark:bg-accent dark:text-accent-fg'
          }`}
        >
          <ArrowUpRight aria-hidden="true" size={16} />
        </span>
      </div>
    </Link>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const { isAuthenticated, role } = useAuth()
  const [jobs, setJobs] = useState<JobResponse[]>([])
  const [totalJobs, setTotalJobs] = useState<number | null>(null)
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
        if (active) {
          setJobs(result.content)
          setTotalJobs(result.totalElements)
        }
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

  const companyNames = Array.from(
    new Set(jobs.map((job) => job.companyName.trim()).filter(Boolean)),
  )
  const marqueeItems =
    companyNames.length >= 3 ? companyNames : fallbackMarqueeItems
  const featuredJob = jobs[0]
  const gridJobs = jobs.slice(1, 5)
  const wideJob = jobs[5]
  const postJobTarget =
    isAuthenticated && role === 'RECRUITER'
      ? '/recruiter/jobs/new'
      : '/register'

  return (
    <div className="bg-page">
      {/* Hero */}
      <section className="overflow-x-clip pt-10 pb-14 sm:pt-16 sm:pb-20">
        <PageContainer>
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)] lg:gap-12">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-pill border border-border bg-surface px-3.5 py-1.5 text-xs font-bold text-text shadow-soft">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-mint"
                />
                {totalJobs !== null
                  ? `${totalJobs.toLocaleString('en-IN')} open ${totalJobs === 1 ? 'role' : 'roles'} live right now`
                  : 'Real openings updated live'}
              </div>

              <h1 className="mt-6 text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-text sm:text-6xl">
                Work that finally{' '}
                <span className="hero-marker">gets your vibe.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg">
                Browse real roles from growing teams on RozgarHub. Fast search,
                transparent applications, and built-in AI resume analysis.
              </p>

              <div className="mt-8 max-w-2xl">
                <JobSearchBar onSearch={handleSearch} />
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-xs font-semibold text-muted">
                    Trending:
                  </span>
                  {quickSearches.map(({ label, params }) => (
                    <Link
                      key={label}
                      to={getJobsPath(params)}
                      className="rounded-pill border border-border bg-surface px-3.5 py-1.5 text-xs font-bold text-text transition-colors hover:border-accent hover:bg-accent hover:text-accent-fg focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Right floating visual cards driven by real data */}
            <div className="relative hidden min-h-[340px] lg:block" aria-hidden={jobs.length === 0}>
              {jobs[0] ? (
                <Link
                  to={`/jobs/${jobs[0].id}`}
                  className="absolute right-10 top-2 z-10 w-72 rounded-[22px] border border-border bg-surface p-5 shadow-float transition-transform hover:-translate-y-1"
                >
                  <div className="flex items-center gap-3">
                    <CompanyAvatar
                      companyName={jobs[0].companyName}
                      logoUrl={jobs[0].companyLogoUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-text">
                        {jobs[0].title}
                      </p>
                      <p className="truncate text-xs font-medium text-muted">
                        {jobs[0].companyName} · {jobs[0].location}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-xl font-extrabold tracking-tight text-text">
                    {formatSalary(jobs[0].salaryMin, jobs[0].salaryMax)}
                  </p>
                </Link>
              ) : (
                <div className="absolute right-10 top-2 z-10 w-72 rounded-[22px] border border-border bg-surface p-5 shadow-float">
                  <div className="flex items-center gap-3">
                    <span className="inline-grid size-10 place-items-center rounded-[11px] bg-lavender text-lavender-ink">
                      <BriefcaseBusiness size={18} />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-text">Fresh openings</p>
                      <p className="text-xs font-medium text-muted">Verified by recruiters</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="absolute right-0 top-34 w-56 rounded-[22px] bg-accent p-5 text-accent-fg shadow-float">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/75">
                  Open roles
                </p>
                <p className="mt-1 text-4xl font-extrabold leading-none tracking-tight text-white">
                  {totalJobs !== null ? totalJobs.toLocaleString('en-IN') : 'Live'}
                </p>
                <p className="mt-2 text-xs font-semibold text-white/85">
                  Updated directly from teams hiring now
                </p>
              </div>

              <Link
                to="/candidate/profile"
                className="dark-bento-glow absolute bottom-2 left-4 z-20 w-72 rounded-[22px] border border-ink-border p-4 text-ink-fg shadow-float transition-transform hover:-translate-y-1"
              >
                <div className="flex items-start gap-3">
                  <span className="inline-grid size-9 shrink-0 place-items-center rounded-full bg-accent text-accent-fg">
                    <Sparkles aria-hidden="true" size={16} />
                  </span>
                  <div>
                    <p className="text-sm font-extrabold">AI Resume Analysis</p>
                    <p className="mt-0.5 text-xs leading-5 text-ink-muted">
                      Get an instant score, missing skills, and suggestions for your PDF resume.
                    </p>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Dark marquee ticker strip */}
      <section
        aria-label="Hiring companies and categories"
        className="overflow-hidden border-y border-ink-border bg-ink-surface py-4 text-ink-fg"
      >
        <div className="flex w-max animate-marquee items-center gap-10 whitespace-nowrap">
          {[...marqueeItems, ...marqueeItems, ...marqueeItems, ...marqueeItems].map(
            (item, index) => (
              <span
                key={`${item}-${index}`}
                className="inline-flex items-center gap-10 text-lg font-extrabold tracking-tight"
              >
                <span>{item}</span>
                <span aria-hidden="true" className="text-accent-light">
                  ★
                </span>
              </span>
            ),
          )}
        </div>
      </section>

      {/* Bento Latest Drops */}
      <PageContainer className="py-16 sm:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
              Fresh this week
            </p>
            <h2 className="mt-1.5 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
              Latest drops
            </h2>
          </div>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-text transition-colors hover:text-accent-text"
          >
            View all jobs
            <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>

        {errorMessage ? (
          <div className="space-y-4">
            <ErrorMessage message={errorMessage} title="Could not load jobs" />
            <Button type="button" onClick={() => setRetryCount((count) => count + 1)}>
              Retry
            </Button>
          </div>
        ) : isLoading ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <SkeletonCard className="min-h-80" />
            <div className="grid gap-5 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          </div>
        ) : jobs.length > 0 ? (
          <div className="space-y-5">
            <div className="grid gap-5 lg:grid-cols-2">
              {featuredJob && (
                <BentoJobCard job={featuredJob} featured />
              )}

              {gridJobs.length > 0 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  {gridJobs.map((job, idx) => (
                    <BentoJobCard
                      key={job.id}
                      job={job}
                      pink={idx === 3}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              {wideJob ? (
                <BentoJobCard job={wideJob} wide />
              ) : (
                <Link
                  to="/jobs"
                  className="group flex items-center justify-between gap-4 rounded-[22px] border border-border bg-surface p-6 transition-all hover:border-text/30 hover:shadow-soft"
                >
                  <div>
                    <h3 className="text-lg font-extrabold tracking-tight text-text">
                      Explore every open role
                    </h3>
                    <p className="mt-1 text-sm text-muted">
                      Filter by job type, location, and salary on the full board.
                    </p>
                  </div>
                  <span className="inline-grid size-10 shrink-0 place-items-center rounded-pill bg-ink text-page transition-transform group-hover:translate-x-0.5 dark:bg-accent dark:text-accent-fg">
                    <ArrowRight aria-hidden="true" size={16} />
                  </span>
                </Link>
              )}

              <div className="flex flex-col justify-between gap-4 rounded-[22px] border-2 border-dashed border-border bg-surface/60 p-6 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-lg font-extrabold tracking-tight text-text">
                    Hiring? Post your next role.
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    Create a listing and manage applicants with built-in AI ranking.
                  </p>
                </div>
                <Link
                  to={postJobTarget}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-pill bg-lavender px-5 text-sm font-extrabold text-lavender-ink transition-opacity hover:opacity-90"
                >
                  <Plus aria-hidden="true" size={16} />
                  Post a job
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={<Search aria-hidden="true" size={20} />}
            title="No jobs posted yet"
            text="New openings will show up here as soon as recruiters publish them."
            action={
              <Link
                to={postJobTarget}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-pill bg-ink px-5 text-sm font-semibold text-page dark:bg-accent dark:text-accent-fg"
              >
                <Plus aria-hidden="true" size={15} />
                Post the first job
              </Link>
            }
          />
        )}
      </PageContainer>

      {/* Dark Resume AI CTA Banner */}
      <PageContainer className="pb-20">
        <section className="dark-bento-glow grid items-center gap-10 rounded-[28px] border border-ink-border p-8 text-ink-fg shadow-soft sm:p-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-accent px-3.5 py-1 text-[11px] font-extrabold text-accent-fg">
              <Sparkles aria-hidden="true" size={12} />
              AI Resume Analyzer
            </span>
            <h2 className="mt-5 text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              Upload your CV.
              <br />
              Get the glow-up.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-ink-muted sm:text-base">
              Paste a job description or run a general check. Our Gemini-powered
              analyzer reviews your PDF resume and tells you exactly what to
              strengthen before you apply.
            </p>

            <ul className="mt-6 space-y-2.5 text-sm font-medium text-ink-fg/90">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 aria-hidden="true" className="shrink-0 text-accent-light" size={16} />
                Overall resume score out of 100
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 aria-hidden="true" className="shrink-0 text-accent-light" size={16} />
                Key strengths and missing skills list
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 aria-hidden="true" className="shrink-0 text-accent-light" size={16} />
                Consent-first analysis with personal details masked
              </li>
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/candidate/profile"
                className="inline-flex h-12 items-center gap-2 rounded-pill bg-accent px-6 text-sm font-extrabold text-accent-fg transition-colors hover:bg-accent-hover"
              >
                Analyze my resume
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
              <Link
                to="/jobs"
                className="inline-flex h-12 items-center rounded-pill border border-ink-border bg-transparent px-6 text-sm font-semibold text-ink-fg transition-colors hover:border-ink-fg/40"
              >
                Browse jobs
              </Link>
            </div>
          </div>

          <div className="rounded-[22px] border border-ink-border bg-ink-surface/80 p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                  What you get
                </p>
                <p className="mt-1 text-base font-extrabold text-ink-fg">
                  AI Resume Review
                </p>
              </div>
              <span className="rounded-pill bg-mint/15 px-3 py-1 text-[11px] font-bold text-mint">
                PDF
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 items-center gap-6 sm:grid-cols-[auto_1fr]">
              <div className="mx-auto grid size-28 place-items-center rounded-full border-[8px] border-accent/30 border-r-accent-light border-t-accent-light text-center">
                <div>
                  <p className="text-2xl font-extrabold leading-none text-ink-fg">
                    100
                  </p>
                  <p className="mt-1 text-[10px] font-semibold text-ink-muted">
                    pt scale
                  </p>
                </div>
              </div>

              <div className="space-y-3.5 text-xs">
                <div>
                  <div className="mb-1.5 flex justify-between font-bold text-ink-fg">
                    <span>Strengths</span>
                    <span className="text-accent-light">Included</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10">
                    <div className="h-full w-4/5 rounded-full bg-accent-light" />
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 flex justify-between font-bold text-ink-fg">
                    <span>Missing skills</span>
                    <span className="text-pink">Included</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10">
                    <div className="h-full w-3/5 rounded-full bg-pink" />
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 flex justify-between font-bold text-ink-fg">
                    <span>Suggestions</span>
                    <span className="text-lavender">Included</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10">
                    <div className="h-full w-11/12 rounded-full bg-lavender" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </PageContainer>
    </div>
  )
}
