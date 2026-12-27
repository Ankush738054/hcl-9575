// Shows recruiter hiring metrics, application charts, and quick links.
import { useEffect, useState } from 'react'
import {
  BriefcaseBusiness,
  FileCheck2,
  FolderOpen,
  RefreshCw,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toApiError } from '../api/client'
import { getRecruiterStats } from '../api/recruiterStats'
import { ApplicationsByStatusChart } from '../components/charts/ApplicationsByStatusChart'
import { ApplicationsOverTimeChart } from '../components/charts/ApplicationsOverTimeChart'
import { ApplicationsPerJobChart } from '../components/charts/ApplicationsPerJobChart'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import type { ApiError } from '../types/api'
import type { RecruiterStatsResponse } from '../types/recruiterStats'

type ResourceState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | { status: 'ready'; data: T }

const SUMMARY_CARDS: Array<{
  key: 'totalJobs' | 'openJobs' | 'totalApplications' | 'shortlistedCount'
  label: string
  icon: typeof BriefcaseBusiness
}> = [
  { key: 'totalJobs', label: 'Total jobs', icon: BriefcaseBusiness },
  { key: 'openJobs', label: 'Open jobs', icon: FolderOpen },
  { key: 'totalApplications', label: 'Total applications', icon: UsersRound },
  { key: 'shortlistedCount', label: 'Shortlisted', icon: FileCheck2 },
]

function getErrorMessage(error: ApiError): string {
  return error.status === 0
    ? 'Cannot reach the server. Please try again.'
    : error.message
}

export default function RecruiterDashboardPage() {
  const [state, setState] = useState<ResourceState<RecruiterStatsResponse>>({
    status: 'loading',
  })
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setState({ status: 'loading' })
    getRecruiterStats(controller.signal)
      .then((stats) => {
        if (active && !controller.signal.aborted) {
          setState({ status: 'ready', data: stats })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setState({ status: 'error', error: toApiError(error) })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [retryCount])

  return (
    <PageContainer className="py-10 sm:py-14">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Recruiter overview
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
            Hiring dashboard
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {state.status === 'ready' && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              <RefreshCw aria-hidden="true" size={15} />
              Refresh
            </Button>
          )}
          <Link
            to="/recruiter/jobs/new"
            className="inline-flex h-10 items-center justify-center rounded-pill bg-ink px-5 text-sm font-semibold text-page transition-opacity hover:opacity-90 dark:bg-accent dark:text-accent-fg"
          >
            + Post a job
          </Link>
        </div>
      </header>

      {state.status === 'loading' ? (
        <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SUMMARY_CARDS.map(({ key }) => (
              <Card
                key={key}
                className="space-y-3 hover:border-border hover:shadow-none"
              >
                <div className="h-4 w-1/2 animate-pulse rounded-pill bg-surface-muted" />
                <div className="h-8 w-1/3 animate-pulse rounded-pill bg-surface-muted/70" />
              </Card>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="h-80 animate-pulse bg-surface hover:border-border hover:shadow-none">
              <div className="h-5 w-44 rounded-pill bg-surface-muted" />
              <div className="mt-6 h-56 rounded-[16px] bg-surface-muted/50" />
            </Card>
            <Card className="h-80 animate-pulse bg-surface hover:border-border hover:shadow-none">
              <div className="h-5 w-44 rounded-pill bg-surface-muted" />
              <div className="mt-6 h-56 rounded-[16px] bg-surface-muted/50" />
            </Card>
          </div>
          <Card className="h-80 animate-pulse bg-surface hover:border-border hover:shadow-none">
            <div className="h-5 w-48 rounded-pill bg-surface-muted" />
            <div className="mt-6 h-56 rounded-[16px] bg-surface-muted/50" />
          </Card>
        </div>
      ) : state.status === 'error' ? (
        <div className="max-w-2xl space-y-4">
          <ErrorMessage
            title="Could not load recruiter dashboard"
            message={getErrorMessage(state.error)}
          />
          <Button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Retry
          </Button>
        </div>
      ) : (
        <div className="space-y-8">
          <section aria-label="Summary metrics">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SUMMARY_CARDS.map(({ key, label, icon: Icon }, index) => {
                const cardStyle =
                  index === 0
                    ? 'dark-bento-glow border border-ink-border text-ink-fg'
                    : index === 1
                      ? 'bg-accent text-accent-fg'
                      : index === 2
                        ? 'bg-lavender text-lavender-ink'
                        : 'border border-border bg-surface text-text'
                const iconStyle =
                  index === 0
                    ? 'bg-accent text-accent-fg'
                    : index === 1
                      ? 'bg-white/20 text-white'
                      : index === 2
                        ? 'bg-lavender-ink text-lavender'
                        : 'bg-pink text-pink-ink'
                const labelStyle =
                  index === 0
                    ? 'text-ink-muted'
                    : index === 1
                      ? 'text-white/80'
                      : index === 2
                        ? 'text-lavender-ink/75'
                        : 'text-muted'

                return (
                  <div
                    key={key}
                    className={`rounded-card p-6 transition-transform duration-150 hover:-translate-y-0.5 ${cardStyle}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs font-bold uppercase tracking-[0.1em] ${labelStyle}`}>
                        {label}
                      </p>
                      <span className={`inline-grid size-9 place-items-center rounded-[12px] ${iconStyle}`}>
                        <Icon aria-hidden="true" size={17} />
                      </span>
                    </div>
                    <p className="mt-4 text-4xl font-extrabold tracking-tight tabular-nums">
                      {new Intl.NumberFormat().format(state.data[key])}
                    </p>
                  </div>
                )
              })}
            </div>
          </section>

          {state.data.totalJobs === 0 ? (
            <Card className="hover:border-border hover:shadow-none">
              <EmptyState
                icon={<BriefcaseBusiness aria-hidden="true" size={20} />}
                title="No jobs posted yet"
                text="Once you publish your first job listing, application trends and pipeline breakdowns will appear here."
                action={
                  <Link
                    to="/recruiter/jobs/new"
                    className="inline-flex h-11 items-center justify-center rounded-pill bg-ink px-6 text-sm font-semibold text-page transition-opacity hover:opacity-90 dark:bg-accent dark:text-accent-fg"
                  >
                    Post your first job
                  </Link>
                }
              />
            </Card>
          ) : (
            <section
              aria-label="Application analytics"
              className="grid gap-6 lg:grid-cols-2"
            >
              <ApplicationsOverTimeChart data={state.data.applicationsOverTime} />
              <ApplicationsByStatusChart data={state.data.applicationsByStatus} />
              <div className="lg:col-span-2">
                <ApplicationsPerJobChart data={state.data.applicationsPerJob} />
              </div>
            </section>
          )}
        </div>
      )}
    </PageContainer>
  )
}
