// Provides URL-synchronized job search, pill filters, paging, and a desktop split detail view.
import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, ExternalLink, SearchX } from 'lucide-react'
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
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useSavedJobIds } from '../hooks/useSavedJobIds'
import type { Page } from '../types/api'
import type { JobType } from '../types/enums'
import type { JobResponse, JobSearchParams } from '../types/job'

const PAGE_SIZE = 10
const DEFAULT_SORT = 'createdAt,desc'

const jobTypeOptions: Array<{ value: JobType; label: string }> = [
  { value: 'FULL_TIME', label: 'Full-time' },
  { value: 'PART_TIME', label: 'Part-time' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'INTERNSHIP', label: 'Internship' },
]

const sortOptions = [
  { value: 'createdAt,desc', label: 'Newest' },
  { value: 'createdAt,asc', label: 'Oldest' },
  { value: 'title,asc', label: 'Title (A-Z)' },
  { value: 'location,asc', label: 'Location (A-Z)' },
  { value: 'deadline,asc', label: 'Deadline (soonest)' },
  { value: 'salaryMin,asc', label: 'Salary (lowest)' },
  { value: 'salaryMax,desc', label: 'Salary (highest)' },
  { value: 'experienceRequired,asc', label: 'Experience (lowest)' },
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
  const sortMenuRef = useRef<HTMLDivElement>(null)
  const [sortOpen, setSortOpen] = useState(false)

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
    if (!sortOpen) {
      return
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        sortMenuRef.current &&
        event.target instanceof Node &&
        !sortMenuRef.current.contains(event.target)
      ) {
        setSortOpen(false)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSortOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [sortOpen])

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
      className="custom-scrollbar sticky top-22 h-fit max-h-[calc(100vh-6.5rem)] min-h-0 overflow-y-auto rounded-[24px] border border-border bg-surface p-6 shadow-soft"
    >
      {selectedJobId && (
        <div className="mb-3 flex justify-end">
          <Link
            to={`/jobs/${selectedJobId}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
          >
            Open full page
            <ExternalLink aria-hidden="true" size={13} />
          </Link>
        </div>
      )}

      {isSearchLoading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : errorMessage ? (
        <div className="space-y-4">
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
            variant="preview"
            job={detailPaneState.job}
            actionSlot={
              <JobApplyAction
                key={detailPaneState.job.id}
                job={detailPaneState.job}
                tone="light"
                layout="stacked"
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
    <PageContainer className="py-8 sm:py-10">
      <div className="space-y-5">
        <JobSearchBar
          initialValues={{ query: keyword, location }}
          submitLabel="Search"
          onSearch={handleSearch}
        />

        {/* Pill filter chips + Sort pill */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateSearchParams({ jobType: '' })}
              className={`h-9 cursor-pointer rounded-pill border px-4 text-xs font-bold transition-colors ${
                !selectedJobType
                  ? 'border-ink bg-ink text-page dark:border-accent dark:bg-accent dark:text-accent-fg'
                  : 'border-border bg-surface text-text hover:border-text/40'
              }`}
            >
              All types
            </button>
            {jobTypeOptions.map(({ value, label }) => {
              const active = selectedJobType === value
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() =>
                    updateSearchParams({ jobType: active ? '' : value })
                  }
                  className={`h-9 cursor-pointer rounded-pill border px-4 text-xs font-bold transition-colors ${
                    active
                      ? 'border-ink bg-ink text-page dark:border-accent dark:bg-accent dark:text-accent-fg'
                      : 'border-border bg-surface text-text hover:border-text/40'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>

          <div ref={sortMenuRef} className="relative flex items-center gap-2">
            <span className="text-xs font-semibold text-muted">Sort</span>
            <button
              type="button"
              id="job-sort"
              aria-haspopup="listbox"
              aria-expanded={sortOpen}
              onClick={() => setSortOpen((open) => !open)}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-pill border border-border bg-surface px-4 text-xs font-bold text-text transition-colors hover:border-text/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span>
                {sortOptions.find((option) => option.value === selectedSort)?.label ??
                  'Newest'}
              </span>
              <ChevronDown
                aria-hidden="true"
                size={14}
                className={`text-muted transition-transform duration-150 ${
                  sortOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {sortOpen && (
              <ul
                role="listbox"
                aria-labelledby="job-sort"
                className="absolute right-0 top-11 z-30 w-52 overflow-hidden rounded-[18px] border border-border bg-surface p-1.5 shadow-float"
              >
                {sortOptions.map((option) => {
                  const isSelected = option.value === selectedSort
                  return (
                    <li key={option.value} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => {
                          updateSearchParams({ sort: option.value })
                          setSortOpen(false)
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-left text-xs font-semibold transition-colors ${
                          isSelected
                            ? 'bg-accent text-accent-fg'
                            : 'text-text hover:bg-surface-muted'
                        }`}
                      >
                        <span>{option.label}</span>
                        {isSelected && <Check aria-hidden="true" size={14} />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>

        <FilterChips
          filters={appliedFilters}
          onRemove={removeFilter}
          onClearAll={clearFilters}
        />

        <section className="pt-2" aria-labelledby="job-results-heading">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h1
              id="job-results-heading"
              className="text-lg font-extrabold tracking-tight text-text sm:text-xl"
            >
              {isSearchLoading
                ? 'Searching jobs…'
                : `${(currentResult?.page.totalElements ?? 0).toLocaleString('en-IN')} ${
                    currentResult?.page.totalElements === 1 ? 'job' : 'jobs'
                  }`}
              {!isSearchLoading && (keyword || location) && (
                <span className="ml-1.5 text-sm font-medium text-muted">
                  {keyword ? `for ${keyword}` : ''}
                  {location ? ` in ${location}` : ''}
                </span>
              )}
            </h1>
            {!isSearchLoading &&
              currentResult &&
              currentResult.page.totalPages > 0 && (
                <p className="text-xs font-semibold text-muted">
                  Page {currentPage} of {currentResult.page.totalPages}
                </p>
              )}
          </div>

          {isSearchLoading ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,2.4fr)]">
              <div className="space-y-3.5">
                {Array.from({ length: 5 }, (_, index) => (
                  <SkeletonCard key={index} />
                ))}
              </div>
              {desktopDetailPane}
            </div>
          ) : errorMessage ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,2.4fr)]">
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
            <div className="grid gap-5 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,2.4fr)]">
              <div>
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
            <>
              <div className="grid gap-5 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,2.4fr)]">
                <div className="min-w-0 space-y-3.5">
                  {currentResult.page.content.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      compact
                      selected={isDesktop && selectedJobId === job.id}
                      onClick={() => selectJob(job.id)}
                      saved={isCandidate ? savedIds.has(job.id) : undefined}
                      saving={isCandidate ? pendingIds.has(job.id) : undefined}
                      onToggleSave={
                        isCandidate ? () => void toggleSave(job.id) : undefined
                      }
                    />
                  ))}
                </div>
                {desktopDetailPane}
              </div>

              {currentResult.page.totalPages > 1 && (
                <div className="mt-8">
                  <Pagination
                    page={currentPage}
                    totalPages={currentResult.page.totalPages}
                    onChange={(nextPage) =>
                      updateSearchParams({ page: String(nextPage) }, false)
                    }
                  />
                </div>
              )}
            </>
          ) : null}
        </section>
      </div>
    </PageContainer>
  )
}
