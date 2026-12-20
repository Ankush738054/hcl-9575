// Provides URL-synchronized job search, backend filters, sorting, and paging.
import { useEffect, useState } from 'react'
import { SearchX } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { searchJobs } from '../api/jobs'
import { toApiError } from '../api/client'
import { JobCard } from '../components/jobs/JobCard'
import { JobSearchBar, type JobSearchValues } from '../components/jobs/JobSearchBar'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { FilterChips } from '../components/ui/FilterChips'
import { Pagination } from '../components/ui/Pagination'
import { Select } from '../components/ui/Select'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import type { Page } from '../types/api'
import type { JobResponse, JobSearchParams } from '../types/job'
import type { JobType } from '../types/enums'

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

function getPageNumber(value: string | null): number {
  const parsedPage = Number.parseInt(value ?? '', 10)
  return Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1
}

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [result, setResult] = useState<Page<JobResponse> | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  const keyword = searchParams.get('keyword') ?? ''
  const location = searchParams.get('location') ?? ''
  const selectedJobType = jobTypeOptions.find(
    ({ value }) => value === searchParams.get('jobType'),
  )?.value
  const selectedSort =
    sortOptions.find(({ value }) => value === searchParams.get('sort'))?.value ??
    DEFAULT_SORT
  const currentPage = getPageNumber(searchParams.get('page'))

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
      nextParams.delete('page')
    }

    setSearchParams(nextParams)
  }

  useEffect(() => {
    const controller = new AbortController()
    let active = true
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
    setResult(null)

    searchJobs(params, controller.signal)
      .then((response) => {
        if (active) setResult(response)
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
    selectedJobType,
    selectedSort,
  ])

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
    setSearchParams({ sort: DEFAULT_SORT })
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

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-5xl">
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
              {isLoading
                ? 'Searching jobs…'
                : `${result?.totalElements ?? 0} jobs found`}
            </h2>
          </div>

          {isLoading ? (
            <div className="max-w-3xl space-y-4">
              {Array.from({ length: 5 }, (_, index) => (
                <SkeletonCard key={index} />
              ))}
            </div>
          ) : errorMessage ? (
            <div className="max-w-3xl space-y-4">
              <ErrorMessage message={errorMessage} title="Could not load jobs" />
              <Button type="button" onClick={() => setRetryCount((count) => count + 1)}>
                Retry
              </Button>
            </div>
          ) : result && result.content.length === 0 ? (
            <EmptyState
              icon={<SearchX aria-hidden="true" size={20} />}
              title="No jobs found"
              text="Try changing your search or clearing the selected filters."
              action={
                <Button type="button" variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : result ? (
            <div className="max-w-3xl space-y-4">
              {result.content.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
              {result.totalPages > 1 && (
                <Pagination
                  page={currentPage}
                  totalPages={result.totalPages}
                  onChange={(nextPage) =>
                    updateSearchParams({ page: String(nextPage) }, false)
                  }
                />
              )}
            </div>
          ) : null}
        </section>
      </div>
    </PageContainer>
  )
}
