// Lists a candidate's applications as stacked cards with segmented progress and a real-data profile strength sidebar.
import { useEffect, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, FileText, Sparkles, Undo2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getMyApplications, withdrawApplication } from '../api/applications'
import { getMyProfile } from '../api/candidateProfile'
import { toApiError } from '../api/client'
import { getMyResumes } from '../api/resumes'
import { StatusStepper } from '../components/applications/StatusStepper'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { CompanyAvatar } from '../components/ui/CompanyAvatar'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Modal } from '../components/ui/Modal'
import { Pagination } from '../components/ui/Pagination'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { StatusPill } from '../components/ui/StatusPill'
import { useToast } from '../components/ui/Toast'
import type { ApplicationResponse } from '../types/application'
import type { ApiError, Page } from '../types/api'
import type { ApplicationStatus } from '../types/enums'

const APPLICATION_STATUSES: ApplicationStatus[] = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW',
  'OFFERED',
  'HIRED',
  'REJECTED',
  'WITHDRAWN',
]
const PAGE_SIZE = 10

type StatusFilter = ApplicationStatus | 'ALL'

type ApplicationsState =
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | {
      status: 'ready'
      applications: ApplicationResponse[]
      totalElements: number
    }

type StrengthState = {
  percent: number
  missing: string[]
  resumeCount: number
} | null

async function loadApplications(
  signal: AbortSignal,
): Promise<{ applications: ApplicationResponse[]; totalElements: number }> {
  const applications: ApplicationResponse[] = []
  let page = 0
  let isLastPage = false
  let totalElements = 0

  while (!isLastPage) {
    const response: Page<ApplicationResponse> = await getMyApplications(
      page,
      signal,
    )
    applications.push(...response.content)
    totalElements = response.totalElements
    isLastPage = response.last
    page = response.page + 1
  }

  return { applications, totalElements }
}

function formatAppliedAt(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    date,
  )
}

function formatStatusLabel(status: ApplicationStatus): string {
  const map: Record<ApplicationStatus, string> = {
    APPLIED: 'Applied',
    UNDER_REVIEW: 'Screening',
    SHORTLISTED: 'Shortlisted',
    INTERVIEW: 'Interview',
    OFFERED: 'Offer',
    HIRED: 'Hired',
    REJECTED: 'Rejected',
    WITHDRAWN: 'Withdrawn',
  }
  return map[status]
}

function canWithdraw(status: ApplicationStatus): boolean {
  return !['WITHDRAWN', 'HIRED', 'REJECTED'].includes(status)
}

export default function CandidateApplicationsPage() {
  const { showToast } = useToast()
  const [retryCount, setRetryCount] = useState(0)
  const [applicationsState, setApplicationsState] =
    useState<ApplicationsState>({ status: 'loading' })
  const [strength, setStrength] = useState<StrengthState>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [page, setPage] = useState(1)
  const [withdrawTarget, setWithdrawTarget] =
    useState<ApplicationResponse | null>(null)
  const [withdrawError, setWithdrawError] = useState('')
  const [withdrawingId, setWithdrawingId] = useState<number | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setApplicationsState({ status: 'loading' })
    loadApplications(controller.signal)
      .then((result) => {
        if (active && !controller.signal.aborted) {
          setApplicationsState({ status: 'ready', ...result })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setApplicationsState({ status: 'error', error: toApiError(error) })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [retryCount])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    Promise.all([
      getMyProfile(controller.signal).catch(() => null),
      getMyResumes(controller.signal).catch(() => []),
    ]).then(([profile, resumes]) => {
      if (!active || controller.signal.aborted) {
        return
      }

      const checks: Array<{ label: string; filled: boolean }> = [
        { label: 'headline', filled: Boolean(profile?.headline?.trim()) },
        { label: 'skills', filled: Boolean(profile?.skills?.trim()) },
        { label: 'about section', filled: Boolean(profile?.about?.trim()) },
        { label: 'location', filled: Boolean(profile?.location?.trim()) },
        { label: 'education', filled: Boolean(profile?.education?.trim()) },
        { label: 'phone number', filled: Boolean(profile?.phone?.trim()) },
        {
          label: 'portfolio or LinkedIn link',
          filled: Boolean(
            profile?.portfolioUrl?.trim() ||
              profile?.linkedinUrl?.trim() ||
              profile?.githubUrl?.trim(),
          ),
        },
        { label: 'resume PDF', filled: resumes.length > 0 },
      ]
      const completed = checks.filter((item) => item.filled).length
      const missing = checks.filter((item) => !item.filled).map((item) => item.label)
      setStrength({
        percent: Math.round((completed / checks.length) * 100),
        missing,
        resumeCount: resumes.length,
      })
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const applications =
    applicationsState.status === 'ready' ? applicationsState.applications : []
  const filteredApplications =
    statusFilter === 'ALL'
      ? applications
      : applications.filter((application) => application.status === statusFilter)
  const totalPages = Math.max(1, Math.ceil(filteredApplications.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const visibleApplications = filteredApplications.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  function chooseStatus(nextFilter: StatusFilter) {
    setStatusFilter(nextFilter)
    setPage(1)
  }

  function openWithdrawModal(application: ApplicationResponse) {
    setWithdrawError('')
    setWithdrawTarget(application)
  }

  async function confirmWithdrawal() {
    if (!withdrawTarget || withdrawingId !== null) {
      return
    }

    const targetId = withdrawTarget.id
    setWithdrawingId(targetId)
    setWithdrawError('')

    try {
      const updated = await withdrawApplication(targetId)
      setApplicationsState((current) =>
        current.status === 'ready'
          ? {
              ...current,
              applications: current.applications.map((application) =>
                application.id === targetId ? updated : application,
              ),
            }
          : current,
      )
      setWithdrawTarget(null)
      showToast('Application withdrawn', 'success')
    } catch (error: unknown) {
      setWithdrawError(toApiError(error).message)
    } finally {
      setWithdrawingId(null)
    }
  }

  const withdrawInProgress =
    withdrawTarget !== null && withdrawingId === withdrawTarget.id

  return (
    <PageContainer className="py-10 sm:py-12">
      <div className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
          My applications
        </h1>
        <p className="mt-1.5 text-sm font-medium text-muted">
          Track every role you have applied to.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <div className="min-w-0">
          {applicationsState.status === 'loading' ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }, (_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          ) : applicationsState.status === 'error' ? (
            <div className="max-w-2xl space-y-4">
              <ErrorMessage
                title="Could not load applications"
                message={applicationsState.error.message}
              />
              <Button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
              >
                Retry
              </Button>
            </div>
          ) : applications.length === 0 ? (
            <EmptyState
              icon={<BriefcaseBusiness aria-hidden="true" size={20} />}
              title="You haven't applied to any jobs yet"
              text="Browse open roles and track your applications here."
              action={
                <Link
                  to="/jobs"
                  className="inline-flex h-11 items-center justify-center rounded-pill bg-ink px-6 text-sm font-semibold text-page transition-opacity hover:opacity-90 dark:bg-accent dark:text-accent-fg"
                >
                  Browse jobs
                </Link>
              }
            />
          ) : (
            <>
              <div
                aria-label="Filter by application status"
                className="mb-5 flex flex-wrap gap-2"
                role="group"
              >
                <button
                  type="button"
                  aria-pressed={statusFilter === 'ALL'}
                  className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pill border px-4 text-xs font-bold transition-colors ${
                    statusFilter === 'ALL'
                      ? 'border-ink bg-ink text-page dark:border-accent dark:bg-accent dark:text-accent-fg'
                      : 'border-border bg-surface text-text hover:border-text/40'
                  }`}
                  onClick={() => chooseStatus('ALL')}
                >
                  <span>All</span>
                  <span className="opacity-70">{applications.length}</span>
                </button>
                {APPLICATION_STATUSES.map((status) => {
                  const count = applications.filter(
                    (application) => application.status === status,
                  ).length
                  if (count === 0 && statusFilter !== status) {
                    return null
                  }

                  return (
                    <button
                      key={status}
                      type="button"
                      aria-pressed={statusFilter === status}
                      className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pill border px-4 text-xs font-bold transition-colors ${
                        statusFilter === status
                          ? 'border-ink bg-ink text-page dark:border-accent dark:bg-accent dark:text-accent-fg'
                          : 'border-border bg-surface text-text hover:border-text/40'
                      }`}
                      onClick={() => chooseStatus(status)}
                    >
                      <span>{formatStatusLabel(status)}</span>
                      <span className="opacity-70">{count}</span>
                    </button>
                  )
                })}
              </div>

              {filteredApplications.length === 0 ? (
                <EmptyState
                  icon={<BriefcaseBusiness aria-hidden="true" size={20} />}
                  title="No applications with this status"
                  text="Choose another status to see more of your applications."
                  action={
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => chooseStatus('ALL')}
                    >
                      Show all applications
                    </Button>
                  }
                />
              ) : (
                <>
                  <div className="space-y-4">
                    {visibleApplications.map((application) => (
                      <article
                        key={application.id}
                        className="rounded-card border border-border bg-surface p-5 shadow-soft/50 transition-shadow hover:shadow-soft sm:p-6"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex min-w-0 items-center gap-3.5">
                            <CompanyAvatar
                              companyName={application.companyName}
                            />
                            <div className="min-w-0">
                              <Link
                                to={`/jobs/${application.jobId}`}
                                className="block truncate text-base font-extrabold tracking-tight text-text hover:text-accent-text hover:underline"
                              >
                                {application.jobTitle}
                              </Link>
                              <p className="mt-0.5 truncate text-xs font-medium text-muted">
                                {application.companyName} · Applied{' '}
                                <time dateTime={application.appliedAt}>
                                  {formatAppliedAt(application.appliedAt)}
                                </time>
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <StatusPill status={application.status} />
                            {canWithdraw(application.status) && (
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={() => openWithdrawModal(application)}
                              >
                                <Undo2 aria-hidden="true" size={14} />
                                Withdraw
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="mt-5">
                          <StatusStepper status={application.status} />
                        </div>

                        {(application.resumeFileName || application.coverNote) && (
                          <div className="mt-4 flex flex-col gap-2 border-t border-border/70 pt-3 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
                            {application.resumeFileName && (
                              <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-text">
                                <FileText
                                  aria-hidden="true"
                                  className="shrink-0 text-accent-text"
                                  size={14}
                                />
                                <span className="truncate">
                                  {application.resumeFileName}
                                </span>
                              </span>
                            )}
                            {application.coverNote && (
                              <p className="line-clamp-1 sm:max-w-sm sm:text-right">
                                {application.coverNote}
                              </p>
                            )}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-6">
                      <Pagination
                        page={currentPage}
                        totalPages={totalPages}
                        onChange={setPage}
                      />
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {/* Right sidebar driven by real profile/resume data */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="dark-bento-glow rounded-card border border-ink-border p-6 text-ink-fg shadow-soft">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
              Profile strength
            </p>
            <p className="mt-2 text-4xl font-extrabold leading-none tracking-tight">
              {strength ? `${strength.percent}%` : '—'}
            </p>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-accent-light transition-all duration-300"
                style={{ width: `${strength?.percent ?? 0}%` }}
              />
            </div>
            <p className="mt-3 text-xs leading-5 text-ink-muted">
              {!strength
                ? 'Loading your profile details…'
                : strength.missing.length === 0
                  ? 'Your profile and resume are complete and ready to impress.'
                  : `Add your ${strength.missing.slice(0, 2).join(' and ')} to reach 100%.`}
            </p>
            <Link
              to="/candidate/profile"
              className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-pill bg-accent px-5 text-xs font-extrabold text-accent-fg transition-colors hover:bg-accent-hover"
            >
              Complete profile
              <ArrowRight aria-hidden="true" size={14} />
            </Link>
          </div>

          <div className="rounded-card bg-lavender p-6 text-lavender-ink">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-lavender-ink/70">
              <Sparkles aria-hidden="true" size={12} />
              AI Resume Analyzer
            </div>
            <p className="mt-2 text-lg font-extrabold leading-snug tracking-tight">
              {strength && strength.resumeCount > 0
                ? `${strength.resumeCount} ${strength.resumeCount === 1 ? 'resume' : 'resumes'} uploaded`
                : 'Stand out faster'}
            </p>
            <p className="mt-1.5 text-xs leading-5 text-lavender-ink/80">
              Run a Gemini-powered review on your PDF resume to check strengths,
              missing skills, and suggestions.
            </p>
            <Link
              to="/candidate/profile"
              className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-lavender-ink underline-offset-4 hover:underline"
            >
              Open Resume AI
              <ArrowRight aria-hidden="true" size={14} />
            </Link>
          </div>
        </aside>
      </div>

      <Modal
        open={withdrawTarget !== null}
        title="Confirm withdrawal"
        description={
          withdrawTarget
            ? `Withdraw application for ${withdrawTarget.jobTitle}?`
            : undefined
        }
        onClose={() => {
          if (withdrawingId === null) {
            setWithdrawTarget(null)
          }
        }}
      >
        <div className="space-y-6">
          {withdrawError && (
            <ErrorMessage
              title="Could not withdraw application"
              message={withdrawError}
            />
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={withdrawingId !== null}
              onClick={() => setWithdrawTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={withdrawInProgress}
              disabled={withdrawingId !== null}
              onClick={() => void confirmWithdrawal()}
            >
              Withdraw
            </Button>
          </div>
        </div>
      </Modal>
    </PageContainer>
  )
}
