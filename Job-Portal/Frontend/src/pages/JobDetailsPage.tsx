// Loads job details and renders the shared application action.
import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toApiError } from '../api/client'
import { getJobById } from '../api/jobs'
import { JobApplyAction } from '../components/jobs/JobApplyAction'
import { JobDetailView } from '../components/jobs/JobDetailView'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { useSavedJobIds } from '../hooks/useSavedJobIds'
import type { ApiError } from '../types/api'
import type { JobResponse } from '../types/job'

type PageState =
  | { requestId: string; status: 'loading' }
  | { requestId: string; status: 'not-found' }
  | { requestId: string; status: 'error'; error: ApiError }
  | { requestId: string; status: 'ready'; job: JobResponse }

export default function JobDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isCandidate, savedIds, pendingIds, toggleSave } = useSavedJobIds()
  const [retryCount, setRetryCount] = useState(0)
  const [pageState, setPageState] = useState<PageState>({
    requestId: '',
    status: 'loading',
  })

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

    getJobById(jobId, controller.signal)
      .then((job) => {
        if (active && !controller.signal.aborted) {
          setPageState({ requestId, status: 'ready', job })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          const apiError = toApiError(error)
          setPageState(
            apiError.status === 404
              ? { requestId, status: 'not-found' }
              : { requestId, status: 'error', error: apiError },
          )
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [id, retryCount])

  const isCurrentRequest = pageState.requestId === (id ?? '')

  if (!isCurrentRequest || pageState.status === 'loading') {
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

  return (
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
      <JobDetailView
        job={pageState.job}
        actionSlot={
          <JobApplyAction
            key={pageState.job.id}
            job={pageState.job}
            saved={isCandidate ? savedIds.has(pageState.job.id) : undefined}
            saving={isCandidate ? pendingIds.has(pageState.job.id) : undefined}
            onToggleSave={
              isCandidate ? () => void toggleSave(pageState.job.id) : undefined
            }
          />
        }
      />
    </PageContainer>
  )
}
