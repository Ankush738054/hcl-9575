// Lists a candidate's applications with status filtering, progress, and withdrawal.
import { useEffect, useState } from 'react'
import { BriefcaseBusiness, FileText, Undo2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getMyApplications, withdrawApplication } from '../api/applications'
import { toApiError } from '../api/client'
import { StatusStepper } from '../components/applications/StatusStepper'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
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

function canWithdraw(status: ApplicationStatus): boolean {
  return !['WITHDRAWN', 'HIRED', 'REJECTED'].includes(status)
}

function WithdrawButton({
  application,
  onClick,
}: {
  application: ApplicationResponse
  onClick: (application: ApplicationResponse) => void
}) {
  if (!canWithdraw(application.status)) {
    return <span className="text-xs text-muted">—</span>
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="secondary"
      onClick={() => onClick(application)}
    >
      <Undo2 aria-hidden="true" size={15} />
      Withdraw
    </Button>
  )
}

export default function CandidateApplicationsPage() {
  const { showToast } = useToast()
  const [retryCount, setRetryCount] = useState(0)
  const [applicationsState, setApplicationsState] =
    useState<ApplicationsState>({ status: 'loading' })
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
      .then(({ applications, totalElements }) => {
        if (active && !controller.signal.aborted) {
          setApplicationsState({
            status: 'ready',
            applications,
            totalElements,
          })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          const apiError = toApiError(error)
          setApplicationsState({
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

  const applications =
    applicationsState.status === 'ready'
      ? applicationsState.applications
      : []
  const filteredApplications =
    statusFilter === 'ALL'
      ? applications
      : applications.filter((application) => application.status === statusFilter)
  const totalPages = Math.ceil(filteredApplications.length / PAGE_SIZE)
  const currentPage = totalPages > 0 ? Math.min(page, totalPages) : 1
  const visibleApplications = filteredApplications.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  function chooseStatus(status: StatusFilter) {
    setStatusFilter(status)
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

    setWithdrawingId(withdrawTarget.id)
    setWithdrawError('')

    try {
      const updatedApplication = await withdrawApplication(withdrawTarget.id)
      setApplicationsState((current) =>
        current.status === 'ready'
          ? {
              ...current,
              applications: current.applications.map((application) =>
                application.id === updatedApplication.id
                  ? updatedApplication
                  : application,
              ),
            }
          : current,
      )
      setWithdrawTarget(null)
      showToast('Application withdrawn', 'success')
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setWithdrawError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setWithdrawingId(null)
    }
  }

  const withdrawInProgress = withdrawTarget?.id === withdrawingId

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-[1120px]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
              Candidate dashboard
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
              My applications
            </h1>
          </div>
          {applicationsState.status === 'ready' && (
            <p className="text-sm font-medium text-muted">
              {applicationsState.totalElements}{' '}
              {applicationsState.totalElements === 1
                ? 'application'
                : 'applications'}
            </p>
          )}
        </div>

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
                className="inline-flex h-12 items-center justify-center rounded-control border border-accent bg-accent px-6 text-sm font-medium text-accent-fg transition-colors hover:border-accent-hover hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent"
              >
                Browse jobs
              </Link>
            }
          />
        ) : (
          <>
            <div
              aria-label="Filter by application status"
              className="mb-6 flex flex-wrap gap-2"
              role="group"
            >
              <button
                type="button"
                aria-pressed={statusFilter === 'ALL'}
                className={`rounded-pill border px-4 py-2 text-xs font-semibold transition-colors ${
                  statusFilter === 'ALL'
                    ? 'border-accent bg-accent-soft text-accent-text'
                    : 'border-border bg-surface text-muted hover:bg-page'
                }`}
                onClick={() => chooseStatus('ALL')}
              >
                All ({applications.length})
              </button>
              {APPLICATION_STATUSES.map((status) => {
                const count = applications.filter(
                  (application) => application.status === status,
                ).length

                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={statusFilter === status}
                    className={`rounded-pill border px-4 py-2 text-xs font-semibold transition-colors ${
                      statusFilter === status
                        ? 'border-accent bg-accent-soft text-accent-text'
                        : 'border-border bg-surface text-muted hover:bg-page'
                    }`}
                    onClick={() => chooseStatus(status)}
                  >
                    {status.replace(/_/g, ' ')} ({count})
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
                <div className="hidden overflow-x-auto rounded-card border border-border bg-surface lg:block">
                  <table className="w-full min-w-[980px] text-left text-sm">
                    <thead className="bg-page text-xs font-semibold uppercase tracking-wide text-muted">
                      <tr>
                        <th className="px-5 py-4">Job</th>
                        <th className="px-5 py-4">Applied</th>
                        <th className="px-5 py-4">Progress</th>
                        <th className="px-5 py-4">Resume</th>
                        <th className="px-5 py-4">Cover note</th>
                        <th className="px-5 py-4">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {visibleApplications.map((application) => (
                        <tr key={application.id} className="align-top">
                          <td className="min-w-64 px-5 py-5">
                            <div className="flex items-center gap-3">
                              <CompanyAvatar
                                companyName={application.companyName}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <Link
                                  to={`/jobs/${application.jobId}`}
                                  className="line-clamp-2 font-semibold text-text hover:text-accent-text hover:underline"
                                >
                                  {application.jobTitle}
                                </Link>
                                <p className="mt-1 truncate text-xs text-muted">
                                  {application.companyName}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-5 py-5 text-muted">
                            <time dateTime={application.appliedAt}>
                              {formatAppliedAt(application.appliedAt)}
                            </time>
                          </td>
                          <td className="min-w-64 px-5 py-5">
                            <StatusPill status={application.status} />
                            <div className="mt-3">
                              <StatusStepper status={application.status} />
                            </div>
                          </td>
                          <td className="max-w-48 px-5 py-5">
                            {application.resumeFileName ? (
                              <span className="inline-flex max-w-full items-center gap-1.5 text-xs text-text">
                                <FileText
                                  aria-hidden="true"
                                  className="shrink-0 text-accent-text"
                                  size={14}
                                />
                                <span className="truncate">
                                  {application.resumeFileName}
                                </span>
                              </span>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </td>
                          <td className="max-w-56 px-5 py-5">
                            {application.coverNote ? (
                              <p className="line-clamp-2 text-xs leading-5 text-muted">
                                {application.coverNote}
                              </p>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-5 py-5">
                            <WithdrawButton
                              application={application}
                              onClick={openWithdrawModal}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-4 lg:hidden">
                  {visibleApplications.map((application) => (
                    <Card key={application.id} className="space-y-4">
                      <div className="flex items-start gap-3">
                        <CompanyAvatar
                          companyName={application.companyName}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/jobs/${application.jobId}`}
                            className="font-semibold text-text hover:text-accent-text hover:underline"
                          >
                            {application.jobTitle}
                          </Link>
                          <p className="mt-1 text-sm text-muted">
                            {application.companyName}
                          </p>
                          <p className="mt-2 text-xs text-muted">
                            Applied{' '}
                            <time dateTime={application.appliedAt}>
                              {formatAppliedAt(application.appliedAt)}
                            </time>
                          </p>
                        </div>
                        <StatusPill status={application.status} />
                      </div>
                      <StatusStepper status={application.status} />
                      {application.resumeFileName && (
                        <p className="inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-text">
                          <FileText
                            aria-hidden="true"
                            className="shrink-0 text-accent-text"
                            size={14}
                          />
                          <span className="truncate">
                            {application.resumeFileName}
                          </span>
                        </p>
                      )}
                      {application.coverNote && (
                        <p className="line-clamp-3 text-sm leading-6 text-muted">
                          {application.coverNote}
                        </p>
                      )}
                      <div className="flex justify-end border-t border-border pt-3">
                        <WithdrawButton
                          application={application}
                          onClick={openWithdrawModal}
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
