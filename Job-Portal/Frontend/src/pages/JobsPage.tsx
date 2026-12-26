// Provides URL-synchronized job search, paging, and a desktop split detail view.
import { useEffect, useRef, useState } from 'react'
import { ExternalLink, SearchX } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toApiError } from '../api/client'
import { getJobById, searchJobs } from '../api/jobs'
import { JobApplyAction } from '../components/jobs/JobApplyAction'
import { JobCard } from '../components/jobs/JobCard'
import { JobDetailView } from '../components/jobs/JobDetailView'
import { JobSearchBar, type JobSearchValues } from '../components/jobs/JobSearchBar'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { FilterChips } from '../components/ui/FilterChips'
import { Pagination } from '../components/ui/Pagination'
import { Select } from '../components/ui/Select'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useSavedJobIds } from '../hooks/useSavedJobIds'
import type { Page } from '../types/api'
import type { JobType } from '../types/enums'
import type { JobResponse, JobSearchParams } from '../types/job'

const PAGE_SIZE = 10
const DEFAULT_SORT = 'createdAt,desc'

const jobTypeOptions: Array<{ value: JobType; label: string }> = [
  { value: 'FULL_TIME', label: 'Full time' },
  { value: 'PART_TIME', label: 'Part time' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'CONTRACT', label: 'Contract' },
]

const sortOptions = [
  { value: 'createdAt,desc', label: 'Newest' },
  { value: 'createdAt,asc', label: 'Oldest' },
  { value: 'title,asc', label: 'Title (A-Z)' },
  { value: 'location,asc', label: 'Location (A-Z)' },
  { value: 'deadline,asc', label: 'Deadline (soonest)' },
  { value: 'salaryMin,asc', label: 'Salary (lowest first)' },
  { value: 'salaryMax,desc', label: 'Salary (highest first)' },
  { value: 'experienceRequired,asc', label: 'Experience (lowest first)' },
]

type SearchUpdates = Partial<
  Record<'keyword' | 'location' | 'jobType' | 'sort' | 'page', string>
>

type SearchResultState = {
  key: string
  requestId: number
  resetSelection: boolean
  page: Page<JobResponse>
}

type DetailPaneState =
  | { status: 'idle' }
  | { jobId: number; status: 'loading' }
  | { jobId: number; status: 'ready'; job: JobResponse }
  | { jobId: number; status: 'error'; message: string }

function getPageNumber(value: string | null): number {
  const parsedPage = Number.parseInt(value ?? '', 10)
  return Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1
}

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const { isCandidate, savedIds, pendingIds, toggleSave } = useSavedJobIds()
  const [resultState, setResultState] = useState<SearchResultState | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [detailRetryCount, setDetailRetryCount] = useState(0)
  const [detailPaneState, setDetailPaneState] = useState<DetailPaneState>({
    status: 'idle',
  })
  const requestSequence = useRef(0)
  const lastSearchKey = useRef<string | null>(null)
  const selectionHandledRequest = useRef<number | null>(null)

  const keyword = searchParams.get('keyword') ?? ''
  const location = searchParams.get('location') ?? ''
  const selectedJobType = jobTypeOptions.find(
    ({ value }) => value === searchParams.get('jobType'),
  )?.value
  const selectedSort =
    sortOptions.find(({ value }) => value === searchParams.get('sort'))?.value ??
    DEFAULT_SORT
  const currentPage = getPageNumber(searchParams.get('page'))
  const selectedJobParam = searchParams.get('job')
  const searchKey = JSON.stringify([
    keyword,
    location,
    selectedJobType ?? '',
    selectedSort,
    currentPage,
  ])
  const currentResult =
    resultState?.key === searchKey ? resultState : null
  const isSearchLoading = isLoading || (!currentResult && !errorMessage)
  const selectedJobFromResults = currentResult?.page.content.find(
    (job) => String(job.id) === selectedJobParam,
  )
  const forceFirstSelection =
    isDesktop &&
    currentResult !== null &&
    currentResult.resetSelection &&
    selectionHandledRequest.current !== currentResult.requestId
  const selectedJob =
    forceFirstSelection
      ? currentResult?.page.content[0]
      : selectedJobFromResults ?? currentResult?.page.content[0]
  const selectedJobId = selectedJob?.id

  function updateSearchParams(updates: SearchUpdates, resetPage = true) {
    const nextParams = new URLSearchParams(searchParams)

    for (const [key, value] of Object.entries(updates)) {
      if (value?.trim()) {
        nextParams.set(key, value)
      } else {
        nextParams.delete(key)
      }
    }

    if (resetPage && !Object.prototype.hasOwnProperty.call(updates, 'page')) {
      nextParams.set('page', '1')
    }

    setSearchParams(nextParams)
  }

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const requestId = requestSequence.current + 1
    requestSequence.current = requestId
    const resetSelection =
      lastSearchKey.current !== null && lastSearchKey.current !== searchKey
    lastSearchKey.current = searchKey
    const params: JobSearchParams = {
      page: currentPage - 1,
      size: PAGE_SIZE,
      sort: selectedSort,
    }

    if (keyword.trim()) params.keyword = keyword.trim()
    if (location.trim()) params.location = location.trim()
    if (selectedJobType) params.jobType = selectedJobType

    setIsLoading(true)
    setErrorMessage('')
    setResultState(null)

    searchJobs(params, controller.signal)
      .then((response) => {
        if (active) {
          setResultState({
            key: searchKey,
            requestId,
            resetSelection,
            page: response,
          })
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
  }, [
    currentPage,
    keyword,
    location,
    retryCount,
    searchKey,
    selectedJobType,
    selectedSort,
  ])

  useEffect(() => {
    if (!currentResult) {
      return
    }

    const lastPage = Math.max(1, currentResult.page.totalPages)
    if (currentPage <= lastPage) {
      return
    }

    const params = new URLSearchParams(searchParams)
    params.set('page', String(lastPage))
    setSearchParams(params, { replace: true })
  }, [currentPage, currentResult, searchParams, setSearchParams])

  useEffect(() => {
    if (!isDesktop || !currentResult) {
      return
    }

    const params = new URLSearchParams(searchParams)
    const selectedJobIsInResults = currentResult.page.content.some(
      (job) => String(job.id) === params.get('job'),
    )
    const isNewResultSet =
      selectionHandledRequest.current !== currentResult.requestId

    if (currentResult.page.content.length === 0) {
      if (params.has('job')) {
        params.delete('job')
        setSearchParams(params, { replace: true })
      }
    } else if (
      isNewResultSet &&
      (currentResult.resetSelection || !selectedJobIsInResults)
    ) {
      params.set('job', String(currentResult.page.content[0].id))
      setSearchParams(params, { replace: true })
    }

    selectionHandledRequest.current = currentResult.requestId
  }, [currentResult, isDesktop, searchParams, setSearchParams])

  useEffect(() => {
    if (!isDesktop || !selectedJobId) {
      setDetailPaneState({ status: 'idle' })
      return
    }

    const controller = new AbortController()
    let active = true
    setDetailPaneState({ jobId: selectedJobId, status: 'loading' })

    getJobById(selectedJobId, controller.signal)
      .then((job) => {
        if (active && !controller.signal.aborted) {
          setDetailPaneState({ jobId: selectedJobId, status: 'ready', job })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setDetailPaneState({
            jobId: selectedJobId,
            status: 'error',
            message: toApiError(error).message,
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [detailRetryCount, isDesktop, selectedJobId])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [currentPage])

  function handleSearch(values: JobSearchValues) {
    updateSearchParams({
      keyword: values.query.trim(),
      location: values.location.trim(),
    })
  }

  function clearFilters() {
    setSearchParams({ page: '1', sort: DEFAULT_SORT })
  }

  function selectJob(jobId: number) {
    if (!isDesktop) {
      navigate(`/jobs/${jobId}`)
      return
    }

    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('job', String(jobId))
    setSearchParams(nextParams, { replace: true })
  }

  const appliedFilters: string[] = []
  if (keyword) appliedFilters.push(`Keyword: ${keyword}`)
  if (location) appliedFilters.push(`Location: ${location}`)
  if (selectedJobType) {
    const label = jobTypeOptions.find(
      ({ value }) => value === selectedJobType,
    )?.label
    if (label) appliedFilters.push(`Job type: ${label}`)
  }

  function removeFilter(filter: string) {
    if (filter.startsWith('Keyword: ')) {
      updateSearchParams({ keyword: '' })
    } else if (filter.startsWith('Location: ')) {
      updateSearchParams({ location: '' })
    } else if (filter.startsWith('Job type: ')) {
      updateSearchParams({ jobType: '' })
    }
  }

  const desktopDetailPane = isDesktop ? (
    <aside
      aria-label="Selected job details"
      className="sticky top-20 h-[calc(100vh-5rem)] min-h-0 overflow-y-auto rounded-card border border-border bg-surface p-4"
    >
      {selectedJobId && (
        <div className="mb-4 flex justify-end">
          <Link
            to={`/jobs/${selectedJobId}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Open full page
            <ExternalLink aria-hidden="true" size={14} />
          </Link>
        </div>
      )}

      {isSearchLoading ? (
        <div className="max-w-3xl space-y-4 lg:max-w-none">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : errorMessage ? (
        <div className="max-w-3xl space-y-4 lg:max-w-none">
          <ErrorMessage
            title="Could not load jobs"
            message={errorMessage}
          />
          <Button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Retry
          </Button>
        </div>
      ) : currentResult?.page.content.length === 0 ? (
        <EmptyState
          icon={<SearchX aria-hidden="true" size={20} />}
          title="No jobs found"
          text="Try changing your search or clearing the selected filters."
        />
      ) : selectedJobId ? (
        detailPaneState.status === 'ready' &&
        detailPaneState.jobId === selectedJobId ? (
          <JobDetailView
            job={detailPaneState.job}
            actionSlot={
              <JobApplyAction
                key={detailPaneState.job.id}
                job={detailPaneState.job}
                saved={isCandidate ? savedIds.has(detailPaneState.job.id) : undefined}
                saving={isCandidate ? pendingIds.has(detailPaneState.job.id) : undefined}
                onToggleSave={
                  isCandidate
                    ? () => void toggleSave(detailPaneState.job.id)
                    : undefined
                }
              />
            }
          />
        ) : detailPaneState.status === 'error' &&
          detailPaneState.jobId === selectedJobId ? (
          <div className="space-y-4">
            <ErrorMessage
              title="Could not load job details"
              message={detailPaneState.message}
            />
            <Button
              type="button"
              onClick={() => setDetailRetryCount((count) => count + 1)}
            >
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )
      ) : (
        <EmptyState
          icon={<SearchX aria-hidden="true" size={20} />}
          title="Select a job"
          text="Choose a listing to view its details."
        />
      )}
    </aside>
  ) : null

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-[1120px]">
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
            Explore opportunities
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
            Find your next job
          </h1>
        </div>

        <JobSearchBar
          initialValues={{ query: keyword, location }}
          onSearch={handleSearch}
        />

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Select
            id="job-type-filter"
            label="Job type"
            placeholder="All job types"
            options={jobTypeOptions}
            value={selectedJobType ?? ''}
            onChange={(event) =>
              updateSearchParams({ jobType: event.target.value })
            }
          />
          <Select
            id="job-sort"
            label="Sort by"
            placeholder="Choose sort order"
            options={sortOptions}
            value={selectedSort}
            onChange={(event) =>
              updateSearchParams({ sort: event.target.value })
            }
          />
        </div>

        <div className="mt-6">
          <FilterChips
            filters={appliedFilters}
            onRemove={removeFilter}
            onClearAll={clearFilters}
          />
        </div>

        <section className="mt-10" aria-labelledby="job-results-heading">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
            <h2
              id="job-results-heading"
              className="text-xl font-bold tracking-tight text-text"
            >
              {isSearchLoading
                ? 'Searching jobs…'
                : `${currentResult?.page.totalElements ?? 0} jobs found`}
            </h2>
          </div>

          {isSearchLoading ? (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="space-y-4">
                {Array.from({ length: 5 }, (_, index) => (
                  <SkeletonCard key={index} />
                ))}
              </div>
              {desktopDetailPane}
            </div>
          ) : errorMessage ? (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="space-y-4">
                <ErrorMessage
                  message={errorMessage}
                  title="Could not load jobs"
                />
                <Button
                  type="button"
                  onClick={() => setRetryCount((count) => count + 1)}
                >
                  Retry
                </Button>
              </div>
              {desktopDetailPane}
            </div>
          ) : currentResult?.page.content.length === 0 ? (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="max-w-3xl lg:max-w-none">
                <EmptyState
                  icon={<SearchX aria-hidden="true" size={20} />}
                  title="No jobs found"
                  text="Try changing your search or clearing the selected filters."
                  action={
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </Button>
                  }
                />
              </div>
              {desktopDetailPane}
            </div>
          ) : currentResult ? (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <div className="min-w-0 max-w-3xl space-y-4 lg:max-w-none">
                {currentResult.page.content.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    selected={isDesktop && selectedJobId === job.id}
                    onClick={() => selectJob(job.id)}
                    saved={isCandidate ? savedIds.has(job.id) : undefined}
                    saving={isCandidate ? pendingIds.has(job.id) : undefined}
                    onToggleSave={
                      isCandidate ? () => void toggleSave(job.id) : undefined
                    }
                  />
                ))}
                {currentResult.page.totalPages > 1 && (
                  <Pagination
                    page={currentPage}
                    totalPages={currentResult.page.totalPages}
                    onChange={(nextPage) =>
                      updateSearchParams({ page: String(nextPage) }, false)
                    }
                  />
                )}
              </div>
              {desktopDetailPane}
            </div>
          ) : null}
        </section>
      </div>
    </PageContainer>
  )
}
