// Displays applicants for a recruiter-owned job and manages their application status.
import { useEffect, useState, type MouseEvent } from 'react'
import { BriefcaseBusiness, ChevronDown, ExternalLink, Mail, Sparkles } from 'lucide-react'
import { useParams, useSearchParams } from 'react-router-dom'
import { getJobApplicants, updateApplicantStatus } from '../api/recruiterApplicants'
import { toApiError } from '../api/client'
import { openApplicantResume } from '../api/resumes'
import { getJobById } from '../api/jobs'
import { JobRankingPanel } from '../components/applications/JobRankingPanel'
import { PageContainer } from '../components/layout/PageContainer'
import { CandidateAvatar } from '../components/profile/CandidateAvatar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Modal } from '../components/ui/Modal'
import { Pagination } from '../components/ui/Pagination'
import { Select } from '../components/ui/Select'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { Textarea } from '../components/ui/Textarea'
import type { ApiError, Page } from '../types/api'
import type {
  RecruiterApplicantResponse,
  StatusUpdateRequest,
} from '../types/application'
import type { ApplicationStatus } from '../types/enums'
import type { JobResponse } from '../types/job'

const PAGE_SIZE = 10
const DEFAULT_SORT = 'appliedAt,desc'
const SORT_OPTIONS = [
  { value: 'appliedAt,desc', label: 'Newest first' },
  { value: 'appliedAt,asc', label: 'Oldest first' },
  { value: 'status,asc', label: 'Status (A-Z)' },
  { value: 'status,desc', label: 'Status (Z-A)' },
]
const NEXT_STATUSES: Record<ApplicationStatus, ApplicationStatus[]> = {
  APPLIED: ['UNDER_REVIEW', 'REJECTED'],
  UNDER_REVIEW: ['SHORTLISTED', 'REJECTED'],
  SHORTLISTED: ['INTERVIEW', 'REJECTED'],
  INTERVIEW: ['OFFERED', 'REJECTED'],
  OFFERED: ['HIRED', 'REJECTED'],
  HIRED: [],
  REJECTED: [],
  WITHDRAWN: [],
}

type ApplicantsState =
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | {
      status: 'ready'
      job: JobResponse
      applicants: Page<RecruiterApplicantResponse>
    }

function getPageNumber(value: string | null): number {
  const page = Number.parseInt(value ?? '', 10)
  return Number.isInteger(page) && page >= 1 ? page : 1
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

function ApplicantsErrorMessage({ error }: { error: ApiError }) {
  const message =
    error.status === 403
      ? 'You do not have permission to view applicants for this job.'
      : error.status === 404
        ? 'This job could not be found.'
        : error.status === 0
          ? 'Cannot reach the server. Please try again.'
          : error.message

  return <ErrorMessage title="Could not load applicants" message={message} />
}

function ApplicantCard({
  applicant,
  onUpdated,
  onConflict,
}: {
  applicant: RecruiterApplicantResponse
  onUpdated: (applicant: RecruiterApplicantResponse) => void
  onConflict: (message: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [selectedStatus, setSelectedStatus] = useState<ApplicationStatus | ''>(
    '',
  )
  const [recruiterNote, setRecruiterNote] = useState(
    applicant.recruiterNote ?? '',
  )
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [openingResume, setOpeningResume] = useState(false)
  const [resumeError, setResumeError] = useState('')
  const [confirmationStatus, setConfirmationStatus] =
    useState<ApplicationStatus | null>(null)
  const availableStatuses = NEXT_STATUSES[applicant.status]

  async function handleOpenResume(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    if (openingResume || applicant.resumeId === null) {
      return
    }

    setOpeningResume(true)
    setResumeError('')

    try {
      await openApplicantResume(applicant.applicationId)
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setResumeError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setOpeningResume(false)
    }
  }

  async function saveStatus(status: ApplicationStatus) {
    if (saving) {
      return
    }

    setSaving(true)
    setSaveError('')
    const request: StatusUpdateRequest = { status }
    const normalizedNote = recruiterNote.trim()

    if (normalizedNote) {
      request.recruiterNote = normalizedNote
    }

    try {
      const updatedApplicant = await updateApplicantStatus(
        applicant.applicationId,
        request,
      )
      onUpdated(updatedApplicant)
      setSelectedStatus('')
      setRecruiterNote(updatedApplicant.recruiterNote ?? '')
      setConfirmationStatus(null)
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setSaveError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
      if (apiError.status === 409) {
        onConflict(apiError.message)
      }
    } finally {
      setSaving(false)
    }
  }

  function submitStatus() {
    if (!selectedStatus) {
      return
    }

    setSaveError('')
    if (selectedStatus === 'REJECTED' || selectedStatus === 'HIRED') {
      setConfirmationStatus(selectedStatus)
      return
    }

    void saveStatus(selectedStatus)
  }

  return (
    <Card
      className={`overflow-hidden p-0 transition-all duration-150 ${
        expanded ? 'border-accent/60 shadow-soft' : 'hover:border-text/30'
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onClick={() => setExpanded((open) => !open)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            setExpanded((open) => !open)
          }
        }}
        className="flex cursor-pointer flex-col gap-4 p-5 transition-colors hover:bg-surface-muted/35 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <CandidateAvatar
            applicationId={applicant.applicationId}
            candidateName={applicant.candidateName}
            hasPhoto={applicant.hasCandidatePhoto}
          />
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold tracking-tight text-text">
              {applicant.candidateName}
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-muted">
              <span className="inline-flex items-center gap-1 break-all">
                <Mail aria-hidden="true" className="shrink-0" size={13} />
                {applicant.candidateEmail}
              </span>
              <span aria-hidden="true">·</span>
              <time dateTime={applicant.appliedAt}>
                Applied {formatAppliedAt(applicant.appliedAt)}
              </time>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:justify-end">
          {applicant.resumeId !== null && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              loading={openingResume}
              disabled={openingResume}
              onClick={(event) => void handleOpenResume(event)}
            >
              <ExternalLink aria-hidden="true" size={14} />
              Open resume
            </Button>
          )}
          <Badge status={applicant.status} />
          <span
            aria-hidden="true"
            className="inline-grid size-8 shrink-0 place-items-center rounded-pill bg-surface-muted text-text transition-transform duration-200"
          >
            <ChevronDown
              size={16}
              className={`transition-transform duration-200 ${
                expanded ? 'rotate-180' : ''
              }`}
            />
          </span>
        </div>
      </div>

      {resumeError && (
        <div className="border-t border-border/70 px-5 py-3">
          <ErrorMessage
            title="Could not open resume"
            message={resumeError}
          />
        </div>
      )}

      {expanded && (
        <div className="space-y-5 border-t border-border bg-page/40 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <section className="rounded-[16px] border border-border bg-surface p-4">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">
                Cover note
              </h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-text">
                {applicant.coverNote || 'No cover note provided.'}
              </p>
            </section>
            <section className="rounded-[16px] border border-border bg-surface p-4">
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted">
                Recruiter note
              </h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-text">
                {applicant.recruiterNote || 'No recruiter note yet.'}
              </p>
            </section>
          </div>

          {availableStatuses.length > 0 && (
            <div className="space-y-4 rounded-[16px] border border-border bg-surface p-4 sm:p-5">
              {saveError && (
                <ErrorMessage title="Could not update status" message={saveError} />
              )}
              <div>
                <Textarea
                  label="Recruiter note"
                  value={recruiterNote}
                  maxLength={1000}
                  rows={3}
                  disabled={saving}
                  onChange={(event) => setRecruiterNote(event.target.value)}
                  placeholder="Add an internal note (optional)"
                />
                <p className="mt-1.5 text-right text-[11px] font-medium text-muted">
                  {recruiterNote.length}/1000
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <Select
                    label="Change status"
                    value={selectedStatus}
                    disabled={saving}
                    placeholder="Choose next status"
                    options={availableStatuses.map((status) => ({
                      value: status,
                      label: status.replace(/_/g, ' '),
                    }))}
                    onChange={(event) => {
                      const nextStatus = availableStatuses.find(
                        (status) => status === event.target.value,
                      )
                      setSelectedStatus(nextStatus ?? '')
                    }}
                  />
                </div>
                <Button
                  type="button"
                  className="h-12 shrink-0"
                  disabled={!selectedStatus || saving}
                  loading={saving}
                  onClick={submitStatus}
                >
                  Save status
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        open={confirmationStatus !== null}
        title={
          confirmationStatus === 'HIRED'
            ? 'Confirm hiring'
            : 'Confirm rejection'
        }
        description={
          confirmationStatus === 'HIRED'
            ? 'Mark this application as hired? This is a final status.'
            : 'Reject this application? This is a final status.'
        }
        onClose={() => {
          if (!saving) {
            setConfirmationStatus(null)
          }
        }}
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={saving}
            onClick={() => setConfirmationStatus(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            loading={saving}
            disabled={confirmationStatus === null}
            onClick={() => {
              if (confirmationStatus) {
                void saveStatus(confirmationStatus)
              }
            }}
          >
            Confirm {confirmationStatus === 'HIRED' ? 'hire' : 'rejection'}
          </Button>
        </div>
      </Modal>
    </Card>
  )
}

export default function RecruiterApplicantsPage() {
  const { id } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const [applicantsState, setApplicantsState] = useState<ApplicantsState>({
    status: 'loading',
  })
  const [retryCount, setRetryCount] = useState(0)
  const [conflictMessage, setConflictMessage] = useState('')
  const [showRankingPanel, setShowRankingPanel] = useState(false)
  const jobId = Number(id)
  const currentPage = getPageNumber(searchParams.get('page'))
  const requestedSort = searchParams.get('sort')
  const selectedSort = SORT_OPTIONS.some(
    ({ value }) => value === requestedSort,
  )
    ? requestedSort!
    : DEFAULT_SORT

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const canonicalParams = new URLSearchParams()
    canonicalParams.set('page', String(currentPage))
    canonicalParams.set('sort', selectedSort)

    if (searchParams.toString() !== canonicalParams.toString()) {
      setSearchParams(canonicalParams, { replace: true })
      return () => controller.abort()
    }

    if (!Number.isSafeInteger(jobId) || jobId < 1) {
      setApplicantsState({
        status: 'error',
        error: {
          timestamp: new Date().toISOString(),
          status: 404,
          error: 'Not Found',
          message: 'This job could not be found.',
          path: '',
        },
      })
      return () => controller.abort()
    }

    setApplicantsState({ status: 'loading' })
    Promise.all([
      getJobById(jobId, controller.signal),
      getJobApplicants(
        jobId,
        currentPage - 1,
        PAGE_SIZE,
        selectedSort,
        controller.signal,
      ),
    ])
      .then(([job, applicants]) => {
        if (active && !controller.signal.aborted) {
          setApplicantsState({ status: 'ready', job, applicants })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setApplicantsState({
            status: 'error',
            error: toApiError(error),
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [
    currentPage,
    jobId,
    retryCount,
    searchParams,
    selectedSort,
    setSearchParams,
  ])

  function updateListParams(page: number, sort: string) {
    const params = new URLSearchParams()
    params.set('page', String(page))
    params.set('sort', sort)
    setSearchParams(params)
  }

  function updateApplicant(updatedApplicant: RecruiterApplicantResponse) {
    setApplicantsState((current) =>
      current.status === 'ready'
        ? {
            ...current,
            applicants: {
              ...current.applicants,
              content: current.applicants.content.map((applicant) =>
                applicant.applicationId === updatedApplicant.applicationId
                  ? updatedApplicant
                  : applicant,
              ),
            },
          }
        : current,
    )
  }

  function handleConflict(message: string) {
    setConflictMessage(message)
    setRetryCount((count) => count + 1)
  }

  const pageData =
    applicantsState.status === 'ready' ? applicantsState.applicants : null
  const totalPages = pageData?.totalPages ?? 0

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      updateListParams(totalPages, selectedSort)
    }
  }, [currentPage, selectedSort, totalPages])

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-[1120px]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
              Recruiter dashboard
            </p>
            <h1 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
              {applicantsState.status === 'ready'
                ? `Applicants for ${applicantsState.job.title}`
                : 'Job applicants'}
            </h1>
            {pageData && (
              <p className="mt-2 text-sm text-muted">
                {pageData.totalElements}{' '}
                {pageData.totalElements === 1 ? 'applicant' : 'applicants'}
              </p>
            )}
          </div>
          {pageData && pageData.totalElements > 0 && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setShowRankingPanel((open) => !open)}
            >
              <Sparkles aria-hidden="true" size={15} />
              Rank with AI
            </Button>
          )}
        </div>

        {showRankingPanel && Number.isSafeInteger(jobId) && jobId >= 1 && (
          <JobRankingPanel
            jobId={jobId}
            onClose={() => setShowRankingPanel(false)}
            onConfirmed={() => setRetryCount((count) => count + 1)}
          />
        )}

        {conflictMessage && (
          <div className="mb-6">
            <ErrorMessage
              title="Application status changed"
              message={conflictMessage}
            />
          </div>
        )}

        {applicantsState.status === 'loading' ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }, (_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : applicantsState.status === 'error' ? (
          <div className="max-w-2xl space-y-4">
            <ApplicantsErrorMessage error={applicantsState.error} />
            <Button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Retry
            </Button>
          </div>
        ) : pageData && pageData.content.length === 0 ? (
          <EmptyState
            icon={<BriefcaseBusiness aria-hidden="true" size={20} />}
            title="No applicants yet"
            text="Applications for this job will appear here."
          />
        ) : pageData ? (
          <>
            <div className="mb-6 max-w-xs">
              <Select
                label="Sort applicants"
                value={selectedSort}
                options={SORT_OPTIONS}
                onChange={(event) =>
                  updateListParams(1, event.target.value || DEFAULT_SORT)
                }
              />
            </div>
            <div className="space-y-4">
              {pageData.content.map((applicant) => (
                <ApplicantCard
                  key={applicant.applicationId}
                  applicant={applicant}
                  onUpdated={updateApplicant}
                  onConflict={handleConflict}
                />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="mt-6">
                <Pagination
                  page={Math.min(currentPage, totalPages)}
                  totalPages={totalPages}
                  onChange={(page) => updateListParams(page, selectedSort)}
                />
              </div>
            )}
          </>
        ) : null}
      </div>
    </PageContainer>
  )
}
