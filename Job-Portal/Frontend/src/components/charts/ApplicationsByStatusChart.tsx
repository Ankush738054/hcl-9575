// Displays a donut chart of applications grouped by status with a full legend.
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { Card } from '../ui/Card'
import type { ApplicationStatus } from '../../types/enums'
import type { ApplicationStatusCount } from '../../types/recruiterStats'

type ApplicationsByStatusChartProps = {
  data: ApplicationStatusCount[]
}

type TooltipPayloadItem = {
  payload?: ApplicationStatusCount
}

const STATUS_META: Record<
  ApplicationStatus,
  { label: string; color: string }
> = {
  APPLIED: { label: 'Applied', color: 'var(--info)' },
  UNDER_REVIEW: { label: 'Under review', color: '#6366F1' },
  SHORTLISTED: { label: 'Shortlisted', color: 'var(--accent)' },
  INTERVIEW: { label: 'Interview', color: 'var(--warning)' },
  OFFERED: { label: 'Offered', color: '#14B8A6' },
  HIRED: { label: 'Hired', color: 'var(--success)' },
  REJECTED: { label: 'Rejected', color: 'var(--danger)' },
  WITHDRAWN: { label: 'Withdrawn', color: 'var(--dot)' },
}

function StatusTooltip({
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
    <div className="rounded-control border border-border bg-surface px-3 py-2 text-sm shadow-soft">
      <p className="font-semibold text-text">{STATUS_META[item.status].label}</p>
      <p className="mt-1 text-muted">
        <span className="font-semibold text-text">
          {new Intl.NumberFormat().format(item.count)}
        </span>{' '}
        {item.count === 1 ? 'application' : 'applications'}
      </p>
    </div>
  )
}

export function ApplicationsByStatusChart({
  data,
}: ApplicationsByStatusChartProps) {
  const nonZeroSlices = data.filter((item) => item.count > 0)
  const total = nonZeroSlices.reduce((sum, item) => sum + item.count, 0)

  return (
    <Card className="flex flex-col hover:border-border hover:shadow-none">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-text">Applications by status</h2>
        <p className="mt-1 text-sm text-muted">
          Current pipeline breakdown
        </p>
      </div>

      {total === 0 ? (
        <div className="grid min-h-56 place-items-center text-center text-sm text-muted">
          No applications yet to break down by status.
        </div>
      ) : (
        <div className="relative h-56 w-full" role="img" aria-label="Donut chart showing applications by status">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={nonZeroSlices}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={86}
                paddingAngle={nonZeroSlices.length > 1 ? 2 : 0}
                stroke="var(--surface)"
                strokeWidth={2}
              >
                {nonZeroSlices.map((entry) => (
                  <Cell
                    key={entry.status}
                    fill={STATUS_META[entry.status].color}
                  />
                ))}
              </Pie>
              <Tooltip content={<StatusTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold tracking-tight text-text">
              {new Intl.NumberFormat().format(total)}
            </span>
            <span className="text-xs font-medium text-muted">Total</span>
          </div>
        </div>
      )}

      <ul
        aria-label="Application status legend"
        className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-4 text-sm"
      >
        {data.map((entry) => {
          const meta = STATUS_META[entry.status]
          const isZero = entry.count === 0

          return (
            <li
              key={entry.status}
              className={`flex min-w-0 items-center justify-between gap-2 ${
                isZero ? 'text-muted opacity-70' : 'text-text'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-pill"
                  style={{ backgroundColor: meta.color }}
                />
                <span className="truncate">{meta.label}</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {new Intl.NumberFormat().format(entry.count)}
              </span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
