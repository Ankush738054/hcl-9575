// Shows platform statistics, user administration, and open job moderation.
import { useEffect, useState } from 'react'
import { BriefcaseBusiness, UsersRound } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { getAdminStats, getAdminUsers, updateAdminUserStatus } from '../api/admin'
import { toApiError } from '../api/client'
import { searchJobs } from '../api/jobs'
import { closeJob } from '../api/recruiterJobs'
import { useAuth } from '../context/AuthContext'
import { PageContainer } from '../components/layout/PageContainer'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Modal } from '../components/ui/Modal'
import { Pagination } from '../components/ui/Pagination'
import { Select } from '../components/ui/Select'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import type { ApiError, Page } from '../types/api'
import type {
  AdminStatsResponse,
  AdminUserResponse,
} from '../types/admin'
import type { Role } from '../types/enums'
import type { JobResponse } from '../types/job'

const PAGE_SIZE = 10
const ROLES: Role[] = ['CANDIDATE', 'RECRUITER', 'ADMIN']
const ROLE_OPTIONS = [
  { value: 'ALL', label: 'All roles' },
  ...ROLES.map((role) => ({ value: role, label: role })),
]
const USER_STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]
const STAT_CARDS: Array<{
  key: keyof AdminStatsResponse
  label: string
}> = [
  { key: 'totalUsers', label: 'Total users' },
  { key: 'totalCandidatesUser', label: 'Candidate users' },
  { key: 'totalRecruitersUser', label: 'Recruiter users' },
  { key: 'totalAdminsUser', label: 'Admin users' },
  { key: 'totalJobs', label: 'Total jobs' },
  { key: 'totalOpenJobs', label: 'Open jobs' },
  { key: 'totalClosedJobs', label: 'Closed jobs' },
  { key: 'totalApplications', label: 'Total applications' },
]

type ResourceState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | { status: 'ready'; data: T }

function getPageNumber(value: string | null): number {
  const page = Number.parseInt(value ?? '', 10)
  return Number.isSafeInteger(page) && page >= 0 ? page : 0
}

function getRole(value: string | null): Role | undefined {
  return ROLES.find((role) => role === value)
}

function getActiveFilter(value: string | null): boolean | undefined {
  if (value === 'true') {
    return true
  }
  if (value === 'false') {
    return false
  }
  return undefined
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    date,
  )
}

function getErrorMessage(error: ApiError): string {
  return error.status === 0
    ? 'Cannot reach the server. Please try again.'
    : error.message
}

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [statsState, setStatsState] = useState<
    ResourceState<AdminStatsResponse>
  >({ status: 'loading' })
  const [usersState, setUsersState] = useState<
    ResourceState<Page<AdminUserResponse>>
  >({ status: 'loading' })
  const [jobsState, setJobsState] =
    useState<ResourceState<Page<JobResponse>>>({ status: 'loading' })
  const [statsRetry, setStatsRetry] = useState(0)
  const [usersRetry, setUsersRetry] = useState(0)
  const [jobsRetry, setJobsRetry] = useState(0)
  const [jobsPage, setJobsPage] = useState(0)
  const [userSavingId, setUserSavingId] = useState<number | null>(null)
  const [userStatusTarget, setUserStatusTarget] =
    useState<AdminUserResponse | null>(null)
  const [userActionError, setUserActionError] = useState('')
  const [jobCloseTarget, setJobCloseTarget] = useState<JobResponse | null>(null)
  const [jobCloseError, setJobCloseError] = useState('')
  const [closingJobId, setClosingJobId] = useState<number | null>(null)

  const usersPage = getPageNumber(searchParams.get('page'))
  const roleFilter = getRole(searchParams.get('role'))
  const activeFilter = getActiveFilter(searchParams.get('active'))

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setStatsState({ status: 'loading' })
    getAdminStats(controller.signal)
      .then((stats) => {
        if (active && !controller.signal.aborted) {
          setStatsState({ status: 'ready', data: stats })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setStatsState({ status: 'error', error: toApiError(error) })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [statsRetry])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setUsersState({ status: 'loading' })
    getAdminUsers(
      {
        page: usersPage,
        size: PAGE_SIZE,
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(activeFilter !== undefined ? { active: activeFilter } : {}),
      },
      controller.signal,
    )
      .then((users) => {
        if (active && !controller.signal.aborted) {
          setUsersState({ status: 'ready', data: users })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setUsersState({ status: 'error', error: toApiError(error) })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [activeFilter, roleFilter, usersPage, usersRetry])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setJobsState({ status: 'loading' })
    searchJobs(
      { page: jobsPage, size: PAGE_SIZE },
      controller.signal,
    )
      .then((jobs) => {
        if (active && !controller.signal.aborted) {
          setJobsState({ status: 'ready', data: jobs })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setJobsState({ status: 'error', error: toApiError(error) })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [jobsPage, jobsRetry])

  function setUserFilters(
    page: number,
    role: Role | undefined,
    activeStatus: boolean | undefined,
  ) {
    const params = new URLSearchParams()
    params.set('page', String(page))
    if (role) {
      params.set('role', role)
    }
    if (activeStatus !== undefined) {
      params.set('active', String(activeStatus))
    }
    setSearchParams(params)
  }

  function handleRoleFilter(value: string) {
    setUserFilters(
      0,
      getRole(value === 'ALL' ? null : value),
      activeFilter,
    )
  }

  function handleStatusFilter(value: string) {
    setUserFilters(
      0,
      roleFilter,
      getActiveFilter(value === 'ALL' ? null : value),
    )
  }

  async function saveUserStatus(user: AdminUserResponse, active: boolean) {
    if (userSavingId !== null || (user.id === currentUser?.id && !active)) {
      return
    }

    setUserSavingId(user.id)
    setUserActionError('')
    try {
      await updateAdminUserStatus(user.id, active)
      setUserStatusTarget(null)
      setUsersRetry((count) => count + 1)
      setStatsRetry((count) => count + 1)
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setUserActionError(getErrorMessage(apiError))
      if (apiError.status === 409) {
        setUsersRetry((count) => count + 1)
        setStatsRetry((count) => count + 1)
      }
    } finally {
      setUserSavingId(null)
    }
  }

  function handleUserStatus(user: AdminUserResponse) {
    setUserActionError('')
    if (user.active) {
      setUserStatusTarget(user)
      return
    }
    void saveUserStatus(user, true)
  }

  async function confirmJobClose() {
    if (!jobCloseTarget || closingJobId !== null) {
      return
    }

    setClosingJobId(jobCloseTarget.id)
    setJobCloseError('')
    try {
      await closeJob(jobCloseTarget.id)
      setJobCloseTarget(null)
      setJobsRetry((count) => count + 1)
      setStatsRetry((count) => count + 1)
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setJobCloseError(getErrorMessage(apiError))
      if (apiError.status === 409) {
        setJobsRetry((count) => count + 1)
        setStatsRetry((count) => count + 1)
      }
    } finally {
      setClosingJobId(null)
    }
  }

  const usersPageData =
    usersState.status === 'ready' ? usersState.data : null
  const jobsPageData = jobsState.status === 'ready' ? jobsState.data : null
  const usersTotalPages = usersPageData?.totalPages ?? 0
  const jobsTotalPages = jobsPageData?.totalPages ?? 0

  useEffect(() => {
    if (usersTotalPages > 0 && usersPage >= usersTotalPages) {
      setUserFilters(usersTotalPages - 1, roleFilter, activeFilter)
    }
  }, [activeFilter, roleFilter, usersPage, usersTotalPages])

  useEffect(() => {
    if (jobsTotalPages > 0 && jobsPage >= jobsTotalPages) {
      setJobsPage(jobsTotalPages - 1)
    }
  }, [jobsPage, jobsTotalPages])

  return (
    <PageContainer className="py-10 sm:py-14">
      <header className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
          Platform administration
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
          Admin dashboard
        </h1>
      </header>

      <section aria-labelledby="platform-stats-heading" className="mb-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <h2
            id="platform-stats-heading"
            className="text-xl font-extrabold tracking-tight text-text"
          >
            Platform statistics
          </h2>
          {statsState.status === 'ready' && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setStatsRetry((count) => count + 1)}
            >
              Refresh stats
            </Button>
          )}
        </div>
        {statsState.status === 'loading' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STAT_CARDS.map(({ key }) => (
              <Card
                key={key}
                className="space-y-3 hover:border-border hover:shadow-none"
              >
                <div className="h-4 w-2/3 animate-pulse rounded-pill bg-surface-muted" />
                <div className="h-8 w-1/3 animate-pulse rounded-pill bg-surface-muted/70" />
              </Card>
            ))}
          </div>
        ) : statsState.status === 'error' ? (
          <div className="max-w-2xl space-y-4">
            <ErrorMessage
              title="Could not load platform statistics"
              message={getErrorMessage(statsState.error)}
            />
            <Button
              type="button"
              onClick={() => setStatsRetry((count) => count + 1)}
            >
              Retry
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STAT_CARDS.map(({ key, label }, index) => {
              const styleClass =
                index === 0
                  ? 'dark-bento-glow border border-ink-border text-ink-fg'
                  : index === 4
                    ? 'bg-accent text-accent-fg'
                    : index === 7
                      ? 'bg-lavender text-lavender-ink'
                      : 'border border-border bg-surface text-text'
              const labelClass =
                index === 0
                  ? 'text-ink-muted'
                  : index === 4
                    ? 'text-white/80'
                    : index === 7
                      ? 'text-lavender-ink/75'
                      : 'text-muted'

              return (
                <div key={key} className={`rounded-card p-6 ${styleClass}`}>
                  <p className={`text-xs font-bold uppercase tracking-[0.08em] ${labelClass}`}>
                    {label}
                  </p>
                  <p className="mt-3 text-4xl font-extrabold tracking-tight tabular-nums">
                    {new Intl.NumberFormat().format(statsState.data[key])}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="users-heading" className="mb-12">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="users-heading" className="text-xl font-bold text-text">
              Users
            </h2>
            {usersPageData && (
              <p className="mt-1 text-sm text-muted">
                {usersPageData.totalElements}{' '}
                {usersPageData.totalElements === 1 ? 'user' : 'users'}
              </p>
            )}
          </div>
          <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-2">
            <Select
              label="Filter by role"
              value={roleFilter ?? 'ALL'}
              options={ROLE_OPTIONS}
              onChange={(event) => handleRoleFilter(event.target.value)}
            />
            <Select
              label="Filter by status"
              value={
                activeFilter === undefined ? 'ALL' : String(activeFilter)
              }
              options={USER_STATUS_OPTIONS}
              onChange={(event) => handleStatusFilter(event.target.value)}
            />
          </div>
        </div>

        {userActionError && !userStatusTarget && (
          <div className="mb-4">
            <ErrorMessage
              title="Could not update user status"
              message={userActionError}
            />
          </div>
        )}

        {usersState.status === 'loading' ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }, (_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : usersState.status === 'error' ? (
          <div className="space-y-4">
            <ErrorMessage
              title="Could not load users"
              message={getErrorMessage(usersState.error)}
            />
            <Button
              type="button"
              onClick={() => setUsersRetry((count) => count + 1)}
            >
              Retry
            </Button>
          </div>
        ) : usersPageData && usersPageData.content.length === 0 ? (
          <EmptyState
            icon={<UsersRound aria-hidden="true" size={20} />}
            title="No users found"
            text="Try changing the role or status filters."
          />
        ) : usersPageData ? (
          <>
            <div className="space-y-4">
              {usersPageData.content.map((user) => {
                const isCurrentAdmin = user.id === currentUser?.id
                const isSaving = userSavingId === user.id

                return (
                  <Card
                    key={user.id}
                    className="space-y-4 hover:border-border hover:shadow-none"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <h3 className="break-words font-semibold text-text">
                          {user.fullName}
                        </h3>
                        <p className="mt-1 break-all text-sm text-muted">
                          {user.email}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-pill border border-border px-3 py-1.5 text-xs font-semibold text-muted">
                          {user.role}
                        </span>
                        <span
                          className={`rounded-pill px-3 py-1.5 text-xs font-semibold ${
                            user.active
                              ? 'bg-success-soft text-success'
                              : 'bg-page text-muted'
                          }`}
                        >
                          {user.active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-muted">
                        Joined {formatDate(user.createdAt)}
                      </p>
                      <div className="flex flex-col items-start gap-2 sm:items-end">
                        <Button
                          type="button"
                          size="sm"
                          variant={user.active ? 'danger' : 'secondary'}
                          loading={isSaving}
                          disabled={
                            userSavingId !== null ||
                            (isCurrentAdmin && user.active)
                          }
                          title={
                            isCurrentAdmin && user.active
                              ? 'You cannot deactivate your own account'
                              : undefined
                          }
                          onClick={() => handleUserStatus(user)}
                        >
                          {user.active ? 'Deactivate' : 'Activate'}
                        </Button>
                        {isCurrentAdmin && user.active && (
                          <span className="text-xs text-muted">
                            You cannot deactivate your own account.
                          </span>
                        )}
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
            {usersTotalPages > 1 && (
              <div className="mt-6">
                <Pagination
                  page={Math.min(usersPage + 1, usersTotalPages)}
                  totalPages={usersTotalPages}
                  onChange={(page) =>
                    setUserFilters(page - 1, roleFilter, activeFilter)
                  }
                />
              </div>
            )}
          </>
        ) : null}
      </section>

      <section aria-labelledby="jobs-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="jobs-heading" className="text-xl font-bold text-text">
              Open jobs
            </h2>
            {jobsPageData && (
              <p className="mt-1 text-sm text-muted">
                {jobsPageData.totalElements}{' '}
                {jobsPageData.totalElements === 1 ? 'open job' : 'open jobs'}
              </p>
            )}
          </div>
        </div>

        {jobsState.status === 'loading' ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }, (_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : jobsState.status === 'error' ? (
          <div className="space-y-4">
            <ErrorMessage
              title="Could not load open jobs"
              message={getErrorMessage(jobsState.error)}
            />
            <Button
              type="button"
              onClick={() => setJobsRetry((count) => count + 1)}
            >
              Retry
            </Button>
          </div>
        ) : jobsPageData && jobsPageData.content.length === 0 ? (
          <EmptyState
            icon={<BriefcaseBusiness aria-hidden="true" size={20} />}
            title="No open jobs"
            text="There are no open job listings to moderate."
          />
        ) : jobsPageData ? (
          <>
            <div className="space-y-4">
              {jobsPageData.content.map((job) => (
                <Card
                  key={job.id}
                  className="space-y-4 hover:border-border hover:shadow-none"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-text">
                        {job.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted">
                        {job.companyName}
                      </p>
                    </div>
                    <Badge status={job.status} />
                  </div>
                  <div className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-3">
                    <p className="text-muted">
                      <span className="font-medium text-text">Location:</span>{' '}
                      {job.location}
                    </p>
                    <p className="text-muted">
                      <span className="font-medium text-text">Type:</span>{' '}
                      {job.jobType.replace(/_/g, ' ')}
                    </p>
                    <p className="text-muted">
                      <span className="font-medium text-text">Posted:</span>{' '}
                      {formatDate(job.createdAt)}
                    </p>
                  </div>
                  <div className="flex justify-end border-t border-border pt-4">
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      disabled={closingJobId !== null}
                      onClick={() => {
                        setJobCloseError('')
                        setJobCloseTarget(job)
                      }}
                    >
                      Close job
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
            {jobsTotalPages > 1 && (
              <div className="mt-6">
                <Pagination
                  page={Math.min(jobsPage + 1, jobsTotalPages)}
                  totalPages={jobsTotalPages}
                  onChange={(page) => setJobsPage(page - 1)}
                />
              </div>
            )}
          </>
        ) : null}
      </section>

      <Modal
        open={userStatusTarget !== null}
        title="Deactivate user?"
        description={
          userStatusTarget
            ? `Deactivate ${userStatusTarget.fullName}'s account? They will no longer be able to use the portal.`
            : undefined
        }
        onClose={() => {
          if (userSavingId === null) {
            setUserStatusTarget(null)
            setUserActionError('')
          }
        }}
      >
        <div className="space-y-6">
          {userActionError && (
            <ErrorMessage
              title="Could not update user status"
              message={userActionError}
            />
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={userSavingId !== null}
              onClick={() => {
                setUserStatusTarget(null)
                setUserActionError('')
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={userStatusTarget !== null &&
                userSavingId === userStatusTarget.id}
              disabled={userStatusTarget === null || userSavingId !== null}
              onClick={() => {
                if (userStatusTarget) {
                  void saveUserStatus(userStatusTarget, false)
                }
              }}
            >
              Deactivate account
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={jobCloseTarget !== null}
        title="Close job?"
        description={
          jobCloseTarget
            ? `Close ${jobCloseTarget.title}? It will no longer appear in public search.`
            : undefined
        }
        onClose={() => {
          if (closingJobId === null) {
            setJobCloseTarget(null)
            setJobCloseError('')
          }
        }}
      >
        <div className="space-y-6">
          {jobCloseError && (
            <ErrorMessage title="Could not close job" message={jobCloseError} />
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={closingJobId !== null}
              onClick={() => {
                setJobCloseTarget(null)
                setJobCloseError('')
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={jobCloseTarget !== null &&
                closingJobId === jobCloseTarget.id}
              disabled={closingJobId !== null || jobCloseTarget === null}
              onClick={() => void confirmJobClose()}
            >
              Close job
            </Button>
          </div>
        </div>
      </Modal>
    </PageContainer>
  )
}
