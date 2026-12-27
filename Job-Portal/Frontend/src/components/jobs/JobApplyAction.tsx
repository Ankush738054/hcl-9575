// Provides role-aware application actions, prior-application checks, resume selection, and submission.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { applyToJob, getMyApplications } from '../../api/applications'
import { toApiError } from '../../api/client'
import { getMyResumes } from '../../api/resumes'
import { Button } from '../../components/ui/Button'
import { ErrorMessage } from '../../components/ui/ErrorMessage'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'
import { StatusPill } from '../../components/ui/StatusPill'
import { Textarea } from '../../components/ui/Textarea'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../context/AuthContext'
import type { ApplicationStatus } from '../../types/enums'
import type { JobResponse } from '../../types/job'
import type { ResumeResponse } from '../../types/resume'
import { BookmarkButton } from './BookmarkButton'

const MAX_COVER_NOTE_LENGTH = 1000

type ApplicationCheckState =
  | { jobId: number; status: 'checking' }
  | {
      jobId: number
      status: 'ready'
      applicationStatus: ApplicationStatus | null
    }
  | { jobId: number; status: 'error'; message: string }

type ResumeLoadState =
  | { status: 'loading' }
  | { status: 'ready'; resumes: ResumeResponse[] }
  | { status: 'error'; message: string }

type ApplicationFieldErrors = {
  coverNote?: string
  resumeId?: string
}

type JobApplyActionProps = {
  job: JobResponse
  saved?: boolean
  saving?: boolean
  onToggleSave?: () => void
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

export function JobApplyAction({
  job,
  saved,
  saving,
  onToggleSave,
}: JobApplyActionProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, role } = useAuth()
  const { showToast } = useToast()
  const [checkRetry, setCheckRetry] = useState(0)
  const [checkState, setCheckState] = useState<ApplicationCheckState>({
    jobId: job.id,
    status: 'checking',
  })
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false)
  const [resumeState, setResumeState] = useState<ResumeLoadState>({
    status: 'loading',
  })
  const [resumeRetry, setResumeRetry] = useState(0)
  const [selectedResumeId, setSelectedResumeId] = useState('')
  const [coverNote, setCoverNote] = useState('')
  const [aiConsent, setAiConsent] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<ApplicationFieldErrors>({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submittingRef = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    if (!isAuthenticated || role !== 'CANDIDATE') {
      setCheckState({
        jobId: job.id,
        status: 'ready',
        applicationStatus: null,
      })
      return () => {
        active = false
        controller.abort()
      }
    }

    setCheckState({ jobId: job.id, status: 'checking' })

    async function checkExistingApplication() {
      try {
        let page = 0
        let isLastPage = false
        let applicationStatus: ApplicationStatus | null = null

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

        if (active && !controller.signal.aborted) {
          setCheckState({
            jobId: job.id,
            status: 'ready',
            applicationStatus,
          })
        }
      } catch (error: unknown) {
        if (active && !controller.signal.aborted) {
          setCheckState({
            jobId: job.id,
            status: 'error',
            message: toApiError(error).message,
          })
        }
      }
    }

    void checkExistingApplication()

    return () => {
      active = false
      controller.abort()
    }
  }, [checkRetry, isAuthenticated, job.id, role])

  useEffect(() => {
    if (!isApplyModalOpen || role !== 'CANDIDATE') {
      return
    }

    const controller = new AbortController()
    let active = true

    setResumeState({ status: 'loading' })
    getMyResumes(controller.signal)
      .then((resumes) => {
        if (active && !controller.signal.aborted) {
          setResumeState({ status: 'ready', resumes })
          setSelectedResumeId((current) =>
            current && resumes.some((r) => String(r.id) === current)
              ? current
              : resumes[0]
                ? String(resumes[0].id)
                : '',
          )
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          const apiError = toApiError(error)
          setResumeState({
            status: 'error',
            message:
              apiError.status === 0
                ? 'Cannot reach the server. Please try again.'
                : apiError.message,
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [isApplyModalOpen, resumeRetry, role])

  function openApplyModal() {
    setCoverNote('')
    setAiConsent(false)
    setFieldErrors({})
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
      checkState.status !== 'ready' ||
      checkState.jobId !== job.id ||
      checkState.applicationStatus ||
      role !== 'CANDIDATE' ||
      resumeState.status !== 'ready' ||
      resumeState.resumes.length === 0
    ) {
      return
    }

    const parsedResumeId = Number(selectedResumeId)
    if (!selectedResumeId || !Number.isInteger(parsedResumeId)) {
      setFieldErrors({ resumeId: 'Please select a resume.' })
      return
    }

    submittingRef.current = true
    setIsSubmitting(true)
    setFormError('')
    setFieldErrors({})

    try {
      const application = await applyToJob(
        job.id,
        parsedResumeId,
        coverNote,
        aiConsent,
      )

      setCheckState({
        jobId: job.id,
        status: 'ready',
        applicationStatus: application.status,
      })
      setIsApplyModalOpen(false)
      showToast('Application submitted', 'success')
    } catch (error: unknown) {
      const apiError = toApiError(error)

      if (apiError.status === 409) {
        setFormError(apiError.message)

        if (apiError.message.toLowerCase().includes('already applied')) {
          setCheckState({
            jobId: job.id,
            status: 'ready',
            applicationStatus: 'APPLIED',
          })
        }
      } else if (apiError.status === 400) {
        const errors: ApplicationFieldErrors = {}

        for (const fieldError of apiError.fieldErrors ?? []) {
          if (fieldError.field === 'coverNote') {
            errors.coverNote = fieldError.message
          } else if (fieldError.field === 'resumeId') {
            errors.resumeId = fieldError.message
          }
        }

        setFieldErrors(errors)
        if (!errors.coverNote && !errors.resumeId) {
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

  function closeApplyModal() {
    if (!isSubmitting) {
      setIsApplyModalOpen(false)
    }
  }

  const currentCheck =
    checkState.jobId === job.id
      ? checkState
      : { jobId: job.id, status: 'checking' as const }
  const applicationsClosed =
    job.status === 'CLOSED' || isPastDeadline(job.deadline)
  const canSubmit =
    resumeState.status === 'ready' &&
    resumeState.resumes.length > 0 &&
    Boolean(selectedResumeId)

  let action: ReactNode = null

  if (!isAuthenticated) {
    action = (
      <Button type="button" onClick={handleApplyAction}>
        Login to apply
      </Button>
    )
  } else if (role === 'CANDIDATE') {
    if (currentCheck.status === 'checking') {
      action = (
        <Button type="button" loading disabled>
          Checking application
        </Button>
      )
    } else if (currentCheck.status === 'error') {
      action = (
        <div className="space-y-3">
          <ErrorMessage
            title="Could not check application status"
            message={currentCheck.message}
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => setCheckRetry((count) => count + 1)}
          >
            Retry
          </Button>
        </div>
      )
    } else if (currentCheck.applicationStatus) {
      action = (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-text">Applied</span>
          <StatusPill status={currentCheck.applicationStatus} />
        </div>
      )
    } else {
      action = (
        <Button
          type="button"
          disabled={applicationsClosed}
          onClick={handleApplyAction}
        >
          {applicationsClosed ? 'Applications closed' : 'Apply now'}
        </Button>
      )
    }
  }

  if (isAuthenticated && role !== 'CANDIDATE') {
    return null
  }

  const actionWithBookmark =
    role === 'CANDIDATE' && onToggleSave ? (
      <div className="flex items-center gap-2">
        <BookmarkButton
          saved={saved ?? false}
          loading={saving ?? false}
          jobTitle={job.title}
          onToggle={onToggleSave}
        />
        {action}
      </div>
    ) : (
      action
    )

  return (
    <>
      <div className="hidden shrink-0 sm:block">{actionWithBookmark}</div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:hidden">
        <div className="mx-auto w-full max-w-[1120px]">{actionWithBookmark}</div>
      </div>
      <Modal
        open={isApplyModalOpen}
        title="Apply for this job"
        description={job.title}
        onClose={closeApplyModal}
      >
        <form className="space-y-6" onSubmit={handleApplicationSubmit}>
          {formError && (
            <ErrorMessage
              title="Could not submit application"
              message={formError}
            />
          )}

          {resumeState.status === 'loading' ? (
            <p className="text-sm text-muted">Loading your resumes…</p>
          ) : resumeState.status === 'error' ? (
            <div className="space-y-3">
              <ErrorMessage
                title="Could not load resumes"
                message={resumeState.message}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setResumeRetry((count) => count + 1)}
              >
                Retry
              </Button>
            </div>
          ) : resumeState.resumes.length === 0 ? (
            <div className="rounded-control border border-border bg-page p-4 text-sm text-text">
              <p>You need to upload a resume before applying for jobs.</p>
              <Link
                to="/candidate/profile"
                className="mt-2 inline-block font-semibold text-accent-text underline-offset-4 hover:underline"
              >
                Go to My Profile to upload a resume
              </Link>
            </div>
          ) : (
            <Select
              id="application-resume"
              label="Resume"
              value={selectedResumeId}
              error={fieldErrors.resumeId}
              placeholder="Select a resume"
              options={resumeState.resumes.map((resume) => ({
                value: String(resume.id),
                label: resume.originalFileName,
              }))}
              onChange={(event) => {
                setSelectedResumeId(event.target.value)
                setFieldErrors((current) => ({ ...current, resumeId: undefined }))
                setFormError('')
              }}
            />
          )}

          <div>
            <Textarea
              label="Cover note"
              id="application-cover-note"
              value={coverNote}
              maxLength={MAX_COVER_NOTE_LENGTH}
              error={fieldErrors.coverNote}
              onChange={(event) => {
                setCoverNote(event.target.value)
                setFieldErrors((current) => ({
                  ...current,
                  coverNote: undefined,
                }))
                setFormError('')
              }}
            />
            <p className="mt-2 text-right text-xs text-muted">
              {coverNote.length}/{MAX_COVER_NOTE_LENGTH}
            </p>
          </div>
          <label
            htmlFor="application-ai-consent"
            className="flex cursor-pointer items-start gap-2.5 text-sm text-text"
          >
            <input
              id="application-ai-consent"
              type="checkbox"
              checked={aiConsent}
              onChange={(event) => setAiConsent(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-accent"
            />
            <span>
              I allow AI (Google Gemini) to analyze my resume for this job.
            </span>
          </label>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={closeApplyModal}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={isSubmitting}
              disabled={!canSubmit || isSubmitting}
            >
              Submit application
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
