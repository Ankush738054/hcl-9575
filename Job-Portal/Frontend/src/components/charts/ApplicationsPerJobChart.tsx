// Displays a horizontal bar chart of applications per job with long-title handling.
import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import type { JobApplicationStat } from '../../types/recruiterStats'

type ApplicationsPerJobChartProps = {
  data: JobApplicationStat[]
}

type TooltipPayloadItem = {
  payload?: JobApplicationStat
  value?: number
}

const DEFAULT_VISIBLE_JOBS = 10
const MAX_LABEL_LENGTH = 26

function truncateLabel(title: string): string {
  const trimmed = title.trim()
  if (trimmed.length <= MAX_LABEL_LENGTH) {
    return trimmed
  }
  return `${trimmed.slice(0, MAX_LABEL_LENGTH - 1)}…`
}

function JobBarTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: TooltipPayloadItem[]
}) {
  if (!active || !payload || payload.length === 0) {
    return null
  }
  const item = payload[0]?.payload
  if (!item) {
    return null
  }

  return (
    <div className="max-w-xs rounded-control border border-border bg-surface px-3 py-2 text-sm shadow-soft">
      <p className="break-words font-semibold text-text">{item.jobTitle}</p>
      <p className="mt-1 text-muted">
        <span className="font-semibold text-text">
          {new Intl.NumberFormat().format(item.count)}
        </span>{' '}
        {item.count === 1 ? 'application' : 'applications'}
      </p>
    </div>
  )
}

export function ApplicationsPerJobChart({
  data,
}: ApplicationsPerJobChartProps) {
  const [showAll, setShowAll] = useState(false)
  const hasManyJobs = data.length > DEFAULT_VISIBLE_JOBS
  const visibleData = showAll ? data : data.slice(0, DEFAULT_VISIBLE_JOBS)
  const chartHeight = Math.max(260, visibleData.length * 44 + 32)
  const hasAnyApplications = data.some((item) => item.count > 0)

  return (
    <Card className="flex flex-col hover:border-border hover:shadow-none">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-text">Applications per job</h2>
          <p className="mt-1 text-sm text-muted">
            {hasManyJobs && !showAll
              ? `Showing top ${DEFAULT_VISIBLE_JOBS} of ${data.length} jobs`
              : `${data.length} ${data.length === 1 ? 'job' : 'jobs'} posted`}
          </p>
        </div>
        {hasManyJobs && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShowAll((current) => !current)}
          >
            {showAll ? `Show top ${DEFAULT_VISIBLE_JOBS}` : `Show all (${data.length})`}
          </Button>
        )}
      </div>

      {data.length === 0 ? (
        <div className="grid min-h-60 place-items-center text-center text-sm text-muted">
          Post a job to compare application counts across listings.
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <div
            className="min-w-[320px]"
            style={{ height: `${chartHeight}px` }}
            role="img"
            aria-label="Bar chart showing applications per job"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={visibleData}
                layout="vertical"
                margin={{ top: 8, right: 24, bottom: 8, left: 8 }}
              >
                <CartesianGrid
                  horizontal={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  domain={hasAnyApplications ? [0, 'auto'] : [0, 1]}
                  tick={{ fill: 'var(--muted)', fontSize: 12 }}
                  axisLine={{ stroke: 'var(--border)' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="jobTitle"
                  width={155}
                  tickFormatter={truncateLabel}
                  tick={{ fill: 'var(--text)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--page)', opacity: 0.7 }}
                  content={<JobBarTooltip />}
                />
                <Bar
                  dataKey="count"
                  fill="var(--accent)"
                  stroke="transparent"
                  strokeWidth={0}
                  radius={[0, 10, 10, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </Card>
  )
}
