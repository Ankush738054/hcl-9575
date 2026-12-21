// Loads job details and provides the candidate application flow.
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { applyToJob, getMyApplications } from '../api/applications'
import { toApiError } from '../api/client'
import { getJobById } from '../api/jobs'
import { JobDetailView } from '../components/jobs/JobDetailView'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Modal } from '../components/ui/Modal'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { StatusPill } from '../components/ui/StatusPill'
import { Textarea } from '../components/ui/Textarea'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import type { ApiError } from '../types/api'
import type { ApplicationStatus } from '../types/enums'
import type { JobResponse } from '../types/job'

const MAX_COVER_NOTE_LENGTH = 1000

type PageState =
  | { requestId: string; status: 'loading' }
  | { requestId: string; status: 'not-found' }
  | { requestId: string; status: 'error'; error: ApiError }
  | {
      requestId: string
      status: 'ready'
      job: JobResponse
      applicationStatus: ApplicationStatus | null
    }

type CoverNoteErrors = {
  coverNote?: string
}

function isPastDeadline(deadline: string | null): boolean {
  if (!deadline) {
    return false
  }

  const today = new Date()
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  return deadline < todayString
}

export default function JobDetailsPage() {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, role } = useAuth()
  const { showToast } = useToast()
  const [retryCount, setRetryCount] = useState(0)
  const [pageState, setPageState] = useState<PageState>({
    requestId: '',
    status: 'loading',
  })
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false)
  const [coverNote, setCoverNote] = useState('')
  const [coverNoteErrors, setCoverNoteErrors] = useState<CoverNoteErrors>({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submittingRef = useRef(false)

  useEffect(() => {
    const requestId = id ?? ''
    const controller = new AbortController()
    let active = true
    const jobId = Number(requestId)

    setPageState({ requestId, status: 'loading' })

    if (!Number.isSafeInteger(jobId) || jobId <= 0) {
      setPageState({ requestId, status: 'not-found' })
      return () => {
        active = false
        controller.abort()
      }
    }

    async function loadJobAndApplicationStatus() {
      try {
        const job = await getJobById(jobId, controller.signal)
        let applicationStatus: ApplicationStatus | null = null

        if (role === 'CANDIDATE') {
          let page = 0
          let isLastPage = false

          while (!isLastPage) {
            const applications = await getMyApplications(
              page,
              controller.signal,
            )
            const existingApplication = applications.content.find(
              (application) => application.jobId === job.id,
            )

            if (existingApplication) {
              applicationStatus = existingApplication.status
              break
            }

            isLastPage = applications.last
            page = applications.page + 1
          }
        }

        if (active && !controller.signal.aborted) {
          setPageState({
            requestId,
            status: 'ready',
            job,
            applicationStatus,
          })
        }
      } catch (error: unknown) {
        if (active && !controller.signal.aborted) {
          const apiError = toApiError(error)
          setPageState(
            apiError.status === 404
              ? { requestId, status: 'not-found' }
              : { requestId, status: 'error', error: apiError },
          )
        }
      }
    }

    void loadJobAndApplicationStatus()

    return () => {
      active = false
      controller.abort()
    }
  }, [id, retryCount, role])

  function openApplyModal() {
    setCoverNote('')
    setCoverNoteErrors({})
    setFormError('')
    setIsApplyModalOpen(true)
  }

  function handleApplyAction() {
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: {
            pathname: location.pathname,
            search: location.search,
            hash: location.hash,
          },
        },
      })
      return
    }

    if (role === 'CANDIDATE') {
      openApplyModal()
    }
  }

  async function handleApplicationSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (
      submittingRef.current ||
      pageState.status !== 'ready' ||
      role !== 'CANDIDATE'
    ) {
      return
    }

    submittingRef.current = true
    setIsSubmitting(true)
    setFormError('')
    setCoverNoteErrors({})

    try {
      const application = await applyToJob(pageState.job.id, coverNote)
      setPageState((current) =>
        current.status === 'ready' &&
        current.requestId === (id ?? '') &&
        current.job.id === application.jobId
          ? { ...current, applicationStatus: application.status }
          : current,
      )
      setIsApplyModalOpen(false)
      showToast('Application submitted', 'success')
    } catch (error: unknown) {
      const apiError = toApiError(error)

      if (apiError.status === 409) {
        setFormError(apiError.message)

        if (apiError.message.toLowerCase().includes('already applied')) {
          setPageState((current) =>
            current.status === 'ready' &&
            current.requestId === (id ?? '')
              ? { ...current, applicationStatus: 'APPLIED' }
              : current,
          )
        }
      } else if (apiError.status === 400) {
        const errors: CoverNoteErrors = {}

        for (const fieldError of apiError.fieldErrors ?? []) {
          if (fieldError.field === 'coverNote') {
            errors.coverNote = fieldError.message
          }
        }

        setCoverNoteErrors(errors)
        if (!errors.coverNote) {
          setFormError(apiError.message)
        }
      } else if (apiError.status === 0) {
        setFormError('Cannot reach the server. Please try again.')
      } else {
        setFormError(apiError.message)
      }
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  const isCurrentRequest = pageState.requestId === (id ?? '')
  const isLoading = !isCurrentRequest || pageState.status === 'loading'

  if (isLoading) {
    return (
      <PageContainer className="py-8 sm:py-12">
        <div className="mb-6">
          <Link
            to="/jobs"
            className="inline-flex items-center gap-2 text-sm font-semibold text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Back to jobs
          </Link>
        </div>
        <div className="space-y-6">
          <SkeletonCard className="min-h-40" />
          <SkeletonCard className="min-h-40" />
          <SkeletonCard className="min-h-40" />
        </div>
      </PageContainer>
    )
  }

  if (pageState.status === 'not-found') {
    return (
      <PageContainer className="py-8 sm:py-12">
        <div className="mb-6">
          <Link
            to="/jobs"
            className="inline-flex items-center gap-2 text-sm font-semibold text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Back to jobs
          </Link>
        </div>
        <EmptyState
          icon={<ArrowLeft aria-hidden="true" size={20} />}
          title="Job not found"
          text="This job may have been removed or the link may be incorrect."
          action={
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/jobs')}
            >
              Back to jobs
            </Button>
          }
        />
      </PageContainer>
    )
  }

  if (pageState.status === 'error') {
    return (
      <PageContainer className="py-8 sm:py-12">
        <div className="mb-6">
          <Link
            to="/jobs"
            className="inline-flex items-center gap-2 text-sm font-semibold text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Back to jobs
          </Link>
        </div>
        <div className="max-w-2xl space-y-4">
          <ErrorMessage
            title="Could not load job"
            message={pageState.error.message}
          />
          <Button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Retry
          </Button>
        </div>
      </PageContainer>
    )
  }

  const { job, applicationStatus } = pageState
  const applicationsClosed =
    job.status === 'CLOSED' || isPastDeadline(job.deadline)
  const canApply = !isAuthenticated || role === 'CANDIDATE'

  let actionSlot: ReactNode = null

  if (!isAuthenticated) {
    actionSlot = (
      <Button type="button" onClick={handleApplyAction}>
        Login to apply
      </Button>
    )
  } else if (role === 'CANDIDATE') {
    actionSlot = applicationStatus ? (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-text">Applied</span>
        <StatusPill status={applicationStatus} />
      </div>
    ) : (
      <Button
        type="button"
        disabled={applicationsClosed}
        onClick={handleApplyAction}
      >
        {applicationsClosed ? 'Applications closed' : 'Apply now'}
      </Button>
    )
  }

  return (
    <>
      <PageContainer className="pb-28 pt-8 sm:py-12">
        <div className="mb-6">
          <Link
            to="/jobs"
            className="inline-flex items-center gap-2 text-sm font-semibold text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Back to jobs
          </Link>
        </div>
        <JobDetailView job={job} actionSlot={actionSlot} />
      </PageContainer>

      {canApply && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:hidden">
          {applicationStatus ? (
            <div className="flex items-center justify-center gap-2">
              <span className="text-sm font-semibold text-text">Applied</span>
              <StatusPill status={applicationStatus} />
            </div>
          ) : !isAuthenticated ? (
            <Button
              type="button"
              className="w-full"
              onClick={handleApplyAction}
            >
              Login to apply
            </Button>
          ) : (
            <Button
              type="button"
              className="w-full"
              disabled={applicationsClosed}
              onClick={handleApplyAction}
            >
              {applicationsClosed ? 'Applications closed' : 'Apply now'}
            </Button>
          )}
        </div>
      )}

      <Modal
        open={isApplyModalOpen}
        title="Apply for this job"
        description={job.title}
        onClose={() => {
          if (!isSubmitting) {
            setIsApplyModalOpen(false)
          }
        }}
      >
        <form className="space-y-6" onSubmit={handleApplicationSubmit}>
          {formError && (
            <ErrorMessage title="Could not submit application" message={formError} />
          )}
          <div>
            <Textarea
              label="Cover note"
              id="application-cover-note"
              value={coverNote}
              maxLength={MAX_COVER_NOTE_LENGTH}
              error={coverNoteErrors.coverNote}
              onChange={(event) => {
                setCoverNote(event.target.value)
                setCoverNoteErrors({})
                setFormError('')
              }}
            />
            <p className="mt-2 text-right text-xs text-muted">
              {coverNote.length}/{MAX_COVER_NOTE_LENGTH}
            </p>
          </div>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={() => setIsApplyModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Submit application
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
