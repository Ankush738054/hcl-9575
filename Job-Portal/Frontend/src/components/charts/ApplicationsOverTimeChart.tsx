// Displays a 30-day line chart of application volume over time.
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card } from '../ui/Card'
import type { DailyApplicationCount } from '../../types/recruiterStats'

type ApplicationsOverTimeChartProps = {
  data: DailyApplicationCount[]
}

type TooltipPayloadItem = {
  payload?: DailyApplicationCount
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-').map((part) => Number.parseInt(part, 10))
  if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) {
    return isoDate
  }
  const date = new Date(parts[0], parts[1] - 1, parts[2])
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function formatLongDate(isoDate: string): string {
  const parts = isoDate.split('-').map((part) => Number.parseInt(part, 10))
  if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) {
    return isoDate
  }
  const date = new Date(parts[0], parts[1] - 1, parts[2])
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function DailyLineTooltip({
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
      <p className="font-semibold text-text">{formatLongDate(item.date)}</p>
      <p className="mt-1 text-muted">
        <span className="font-semibold text-text">
          {new Intl.NumberFormat().format(item.count)}
        </span>{' '}
        {item.count === 1 ? 'application' : 'applications'}
      </p>
    </div>
  )
}

export function ApplicationsOverTimeChart({
  data,
}: ApplicationsOverTimeChartProps) {
  const totalInRange = data.reduce((sum, item) => sum + item.count, 0)

  return (
    <Card className="flex flex-col hover:border-border hover:shadow-none">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-text">
            Applications over time
          </h2>
          <p className="mt-1 text-sm text-muted">Last 30 days</p>
        </div>
        <span className="text-sm font-semibold text-text tabular-nums">
          {new Intl.NumberFormat().format(totalInRange)} total
        </span>
      </div>

      <div
        className="h-64 w-full"
        role="img"
        aria-label="Line chart showing applications over the last 30 days"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 16, bottom: 8, left: -12 }}
          >
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickFormatter={formatShortDate}
              minTickGap={28}
              tick={{ fill: 'var(--muted)', fontSize: 12 }}
              axisLine={{ stroke: 'var(--border)' }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              domain={totalInRange > 0 ? [0, 'auto'] : [0, 1]}
              tick={{ fill: 'var(--muted)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<DailyLineTooltip />} />
            <Line
              type="monotone"
              dataKey="count"
              stroke="var(--accent)"
              strokeWidth={2.5}
              dot={false}
              activeDot={{
                r: 5,
                fill: 'var(--accent)',
                stroke: 'var(--surface)',
                strokeWidth: 2,
              }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
