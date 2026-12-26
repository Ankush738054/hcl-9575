// Displays a paginated list of the candidate's saved jobs with unsave controls.
import { useEffect, useState } from 'react'
import { Bookmark } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toApiError } from '../api/client'
import { getSavedJobs, unsaveJob } from '../api/savedJobs'
import { JobCard } from '../components/jobs/JobCard'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Pagination } from '../components/ui/Pagination'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { useToast } from '../components/ui/Toast'
import type { Page } from '../types/api'
import type { SavedJobResponse } from '../types/savedJob'

const PAGE_SIZE = 10

function formatSavedDate(dateString: string): string {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) {
    return 'Saved recently'
  }

  return `Saved ${new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)}`
}

export default function SavedJobsPage() {
  const { showToast } = useToast()
  const [currentPage, setCurrentPage] = useState(1)
  const [reloadCount, setReloadCount] = useState(0)
  const [pageData, setPageData] = useState<Page<SavedJobResponse> | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [pendingIds, setPendingIds] = useState<Set<number>>(() => new Set())

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setIsLoading(true)
    setErrorMessage('')

    getSavedJobs(currentPage - 1, PAGE_SIZE, controller.signal)
      .then((response) => {
        if (active && !controller.signal.aborted) {
          setPageData(response)
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setErrorMessage(toApiError(error).message)
        }
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [currentPage, reloadCount])

  async function handleUnsave(jobId: number) {
    if (pendingIds.has(jobId)) {
      return
    }

    setPendingIds((prev) => new Set(prev).add(jobId))

    try {
      await unsaveJob(jobId)
      const isLastItemOnPage =
        pageData !== null && pageData.content.length === 1 && currentPage > 1

      if (isLastItemOnPage) {
        setCurrentPage((page) => Math.max(1, page - 1))
      } else {
        setPageData((prev) =>
          prev
            ? {
                ...prev,
                content: prev.content.filter((item) => item.job.id !== jobId),
                totalElements: Math.max(0, prev.totalElements - 1),
              }
            : prev,
        )
        setReloadCount((count) => count + 1)
      }
      showToast('Removed from saved jobs', 'success')
    } catch (error: unknown) {
      showToast(toApiError(error).message, 'error')
    } finally {
      setPendingIds((prev) => {
        const next = new Set(prev)
        next.delete(jobId)
        return next
      })
    }
  }

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-[1120px]">
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
            Candidate workspace
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
            Saved jobs
          </h1>
          <p className="mt-2 text-sm text-muted">
            Keep track of roles you want to revisit or apply to later.
          </p>
        </div>

        {isLoading && !pageData ? (
          <div className="max-w-3xl space-y-4">
            {Array.from({ length: 4 }, (_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : errorMessage ? (
          <div className="max-w-2xl space-y-4">
            <ErrorMessage
              title="Could not load saved jobs"
              message={errorMessage}
            />
            <Button
              type="button"
              onClick={() => setReloadCount((count) => count + 1)}
            >
              Retry
            </Button>
          </div>
        ) : !pageData || pageData.content.length === 0 ? (
          <div className="max-w-2xl">
            <EmptyState
              icon={<Bookmark aria-hidden="true" size={20} />}
              title="No saved jobs yet"
              text="Bookmark open jobs while browsing to find them here anytime."
              action={
                <Link
                  to="/jobs"
                  className="inline-flex h-10 items-center justify-center rounded-control border border-accent bg-accent px-4 text-sm font-medium text-accent-fg transition-colors duration-150 hover:border-accent-hover hover:bg-accent-hover"
                >
                  Browse jobs
                </Link>
              }
            />
          </div>
        ) : (
          <div className="max-w-3xl space-y-4">
            <p className="text-sm font-medium text-muted">
              {pageData.totalElements}{' '}
              {pageData.totalElements === 1 ? 'saved job' : 'saved jobs'}
            </p>
            {pageData.content.map((item) => (
              <div key={item.job.id} className="space-y-1.5">
                <JobCard
                  job={item.job}
                  saved
                  saving={pendingIds.has(item.job.id)}
                  onToggleSave={() => void handleUnsave(item.job.id)}
                />
                <p className="px-1 text-xs text-muted">
                  {formatSavedDate(item.savedAt)}
                </p>
              </div>
            ))}
            {pageData.totalPages > 1 && (
              <Pagination
                page={currentPage}
                totalPages={pageData.totalPages}
                onChange={(nextPage) => setCurrentPage(nextPage)}
              />
            )}
          </div>
        )}
      </div>
    </PageContainer>
  )
}
