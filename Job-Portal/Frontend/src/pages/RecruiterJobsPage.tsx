// Lists a recruiter's jobs with status filters, applicant counts, and close actions.
import { useEffect, useRef, useState } from 'react'
import { BriefcaseBusiness, Pencil, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { closeJob, getMyJobs } from '../api/recruiterJobs'
import { toApiError } from '../api/client'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Modal } from '../components/ui/Modal'
import { Pagination } from '../components/ui/Pagination'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { useToast } from '../components/ui/Toast'
import type { ApiError, Page } from '../types/api'
import type { JobStatus } from '../types/enums'
import type { JobResponse, RecruiterJobResponse } from '../types/job'

const PAGE_SIZE = 10
type JobStatusFilter = 'ALL' | JobStatus

type RecruiterJobsState =
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | {
      status: 'ready'
      jobs: RecruiterJobResponse[]
      totalElements: number
    }

async function loadRecruiterJobs(
  signal: AbortSignal,
): Promise<{ jobs: RecruiterJobResponse[]; totalElements: number }> {
  const jobs: RecruiterJobResponse[] = []
  let page = 0
  let isLastPage = false
  let totalElements = 0

  while (!isLastPage) {
    const response: Page<RecruiterJobResponse> = await getMyJobs(
      page,
      signal,
    )
    jobs.push(...response.content)
    totalElements = response.totalElements
    isLastPage = response.last
    page = response.page + 1
  }

  return { jobs, totalElements }
}

function formatDeadline(deadline: string | null): string {
  if (!deadline) {
    return 'No deadline'
  }

  const [year, month, day] = deadline.split('-').map(Number)
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(year, month - 1, day))
}

function jobTypeLabel(job: JobResponse): string {
  return job.jobType.replace(/_/g, ' ')
}

function EditJobAction({ job }: { job: JobResponse }) {
  return job.status === 'OPEN' ? (
    <Link
      to={`/recruiter/jobs/${job.id}/edit`}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-control border border-border bg-surface px-4 text-sm font-medium text-text transition-colors hover:bg-page focus-visible:outline-2 focus-visible:outline-accent"
    >
      <Pencil aria-hidden="true" size={14} />
      Edit
    </Link>
  ) : (
    <Button
      type="button"
      size="sm"
      variant="secondary"
      disabled
      title="Closed jobs can't be edited"
    >
      <Pencil aria-hidden="true" size={14} />
      Edit
    </Button>
  )
}

function RecruiterJobActions({
  job,
  onClose,
}: {
  job: JobResponse
  onClose: (job: JobResponse) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <EditJobAction job={job} />
      {job.status === 'OPEN' && (
        <Button
          type="button"
          size="sm"
          variant="danger"
          onClick={() => onClose(job)}
        >
          Close
        </Button>
      )}
    </div>
  )
}

export default function RecruiterJobsPage() {
  const { showToast } = useToast()
  const [retryCount, setRetryCount] = useState(0)
  const [jobsState, setJobsState] =
    useState<RecruiterJobsState>({ status: 'loading' })
  const [statusFilter, setStatusFilter] = useState<JobStatusFilter>('ALL')
  const [page, setPage] = useState(1)
  const [closeTarget, setCloseTarget] = useState<JobResponse | null>(null)
  const [closeError, setCloseError] = useState('')
  const [closingId, setClosingId] = useState<number | null>(null)
  const closingRef = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setJobsState({ status: 'loading' })
    loadRecruiterJobs(controller.signal)
      .then(({ jobs, totalElements }) => {
        if (active && !controller.signal.aborted) {
          setJobsState({ status: 'ready', jobs, totalElements })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          const apiError = toApiError(error)
          setJobsState({
            status: 'error',
            error: {
              ...apiError,
              message:
                apiError.status === 0
                  ? 'Cannot reach the server. Please try again.'
                  : apiError.message,
            },
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [retryCount])

  const jobs = jobsState.status === 'ready' ? jobsState.jobs : []
  const filteredJobs =
    statusFilter === 'ALL'
      ? jobs
      : jobs.filter(({ job }) => job.status === statusFilter)
  const totalPages = Math.ceil(filteredJobs.length / PAGE_SIZE)
  const currentPage = totalPages > 0 ? Math.min(page, totalPages) : 1
  const visibleJobs = filteredJobs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  function chooseStatus(status: JobStatusFilter) {
    setStatusFilter(status)
    setPage(1)
  }

  function openCloseModal(job: JobResponse) {
    setCloseError('')
    setCloseTarget(job)
  }

  async function confirmClose() {
    if (!closeTarget || closingRef.current) {
      return
    }

    closingRef.current = true
    setClosingId(closeTarget.id)
    setCloseError('')

    try {
      const closedJob = await closeJob(closeTarget.id)
      setJobsState((current) =>
        current.status === 'ready'
          ? {
              ...current,
              jobs: current.jobs.map((recruiterJob) =>
                recruiterJob.job.id === closedJob.id
                  ? { ...recruiterJob, job: closedJob }
                  : recruiterJob,
              ),
            }
          : current,
      )
      if (statusFilter === 'OPEN') {
        setStatusFilter('ALL')
        setPage(1)
      }
      setCloseTarget(null)
      showToast('Job closed', 'success')
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setCloseError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      closingRef.current = false
      setClosingId(null)
    }
  }

  const closeInProgress = closeTarget?.id === closingId

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-[1120px]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
              Recruiter dashboard
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
              My jobs
            </h1>
            {jobsState.status === 'ready' && (
              <p className="mt-2 text-sm text-muted">
                {jobsState.totalElements}{' '}
                {jobsState.totalElements === 1 ? 'job posted' : 'jobs posted'}
              </p>
            )}
          </div>
          <Link
            to="/recruiter/jobs/new"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-pill bg-ink px-6 text-sm font-semibold text-page transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-accent dark:bg-accent dark:text-accent-fg"
          >
            <Plus aria-hidden="true" size={17} />
            Post a job
          </Link>
        </div>

        {jobsState.status === 'loading' ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }, (_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : jobsState.status === 'error' ? (
          <div className="max-w-2xl space-y-4">
            <ErrorMessage
              title="Could not load jobs"
              message={jobsState.error.message}
            />
            <Button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Retry
            </Button>
          </div>
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={<BriefcaseBusiness aria-hidden="true" size={20} />}
            title="You haven't posted any jobs yet"
            text="Create a job listing to start receiving applications."
            action={
              <Link
                to="/recruiter/jobs/new"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-pill bg-ink px-6 text-sm font-semibold text-page transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-accent dark:bg-accent dark:text-accent-fg"
              >
                <Plus aria-hidden="true" size={17} />
                Post your first job
              </Link>
            }
          />
        ) : (
          <>
            <div
              aria-label="Filter jobs by status"
              className="mb-6 flex flex-wrap gap-2"
              role="group"
            >
              {(['ALL', 'OPEN', 'CLOSED'] as const).map((status) => {
                const count =
                  status === 'ALL'
                    ? jobs.length
                    : jobs.filter(({ job }) => job.status === status).length
                const label = status === 'ALL' ? 'All' : status

                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={statusFilter === status}
                    className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-pill border px-4 text-xs font-bold capitalize transition-colors ${
                      statusFilter === status
                        ? 'border-ink bg-ink text-page dark:border-accent dark:bg-accent dark:text-accent-fg'
                        : 'border-border bg-surface text-text hover:border-text/40'
                    }`}
                    onClick={() => chooseStatus(status)}
                  >
                    {label} ({count})
                  </button>
                )
              })}
            </div>

            {filteredJobs.length === 0 ? (
              <EmptyState
                icon={<BriefcaseBusiness aria-hidden="true" size={20} />}
                title={`No ${statusFilter.toLowerCase()} jobs`}
                text="Choose another status to see more of your job listings."
                action={
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => chooseStatus('ALL')}
                  >
                    Show all jobs
                  </Button>
                }
              />
            ) : (
              <>
                <div className="hidden overflow-x-auto rounded-card border border-border bg-surface lg:block">
                  <table className="w-full min-w-[980px] text-left text-sm">
                    <thead className="bg-page text-xs font-semibold uppercase tracking-wide text-muted">
                      <tr>
                        <th className="px-5 py-4">Job title</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4">Job type</th>
                        <th className="px-5 py-4">Location</th>
                        <th className="px-5 py-4">Deadline</th>
                        <th className="px-5 py-4">Applicants</th>
                        <th className="px-5 py-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {visibleJobs.map(({ job, applicationCount }) => (
                        <tr key={job.id} className="align-middle">
                          <td className="min-w-56 px-5 py-5">
                            <Link
                              to={`/jobs/${job.id}`}
                              className="font-semibold text-text hover:text-accent-text hover:underline"
                            >
                              {job.title}
                            </Link>
                            <p className="mt-1 text-xs text-muted">
                              {job.companyName}
                            </p>
                          </td>
                          <td className="px-5 py-5">
                            <Badge status={job.status} />
                          </td>
                          <td className="whitespace-nowrap px-5 py-5 text-muted">
                            {jobTypeLabel(job)}
                          </td>
                          <td className="px-5 py-5 text-muted">{job.location}</td>
                          <td className="whitespace-nowrap px-5 py-5 text-muted">
                            {formatDeadline(job.deadline)}
                          </td>
                          <td className="px-5 py-5">
                            <Link
                              to={`/recruiter/jobs/${job.id}/applicants`}
                              className="font-semibold text-accent-text hover:underline"
                              aria-label={`${applicationCount} applicants for ${job.title}`}
                            >
                              View applicants ({applicationCount})
                            </Link>
                          </td>
                          <td className="whitespace-nowrap px-5 py-5">
                            <RecruiterJobActions
                              job={job}
                              onClose={openCloseModal}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-4 lg:hidden">
                  {visibleJobs.map(({ job, applicationCount }) => (
                    <Card key={job.id} className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={`/jobs/${job.id}`}
                            className="font-semibold text-text hover:text-accent-text hover:underline"
                          >
                            {job.title}
                          </Link>
                          <p className="mt-1 text-sm text-muted">
                            {job.companyName}
                          </p>
                        </div>
                        <Badge status={job.status} />
                      </div>
                      <div className="grid grid-cols-2 gap-3 border-y border-border py-3 text-sm">
                        <div>
                          <p className="text-xs text-muted">Job type</p>
                          <p className="mt-1 font-medium text-text">
                            {jobTypeLabel(job)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted">Location</p>
                          <p className="mt-1 font-medium text-text">
                            {job.location}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted">Deadline</p>
                          <p className="mt-1 font-medium text-text">
                            {formatDeadline(job.deadline)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted">Applicants</p>
                          <Link
                            to={`/recruiter/jobs/${job.id}/applicants`}
                            className="mt-1 inline-block font-semibold text-accent-text hover:underline"
                            aria-label={`${applicationCount} applicants for ${job.title}`}
                          >
                            View applicants ({applicationCount})
                          </Link>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <RecruiterJobActions
                          job={job}
                          onClose={openCloseModal}
                        />
                      </div>
                    </Card>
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

      <Modal
        open={closeTarget !== null}
        title="Close job?"
        description={
          closeTarget
            ? `Close ${closeTarget.title}? It will no longer appear in public search.`
            : undefined
        }
        onClose={() => {
          if (closingId === null) {
            setCloseTarget(null)
          }
        }}
      >
        <div className="space-y-6">
          {closeError && (
            <ErrorMessage title="Could not close job" message={closeError} />
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={closingId !== null}
              onClick={() => setCloseTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={closeInProgress}
              disabled={closingId !== null}
              onClick={() => void confirmClose()}
            >
              Close job
            </Button>
          </div>
        </div>
      </Modal>
    </PageContainer>
  )
}
