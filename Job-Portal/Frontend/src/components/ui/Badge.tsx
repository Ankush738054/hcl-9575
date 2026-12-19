// Displays application and job statuses with soft semantic colors.
import type { ApplicationStatus, JobStatus } from '../../types/enums'

export type BadgeStatus = ApplicationStatus | JobStatus

export type BadgeProps = {
  status: BadgeStatus
  className?: string
}

const statusClasses: Record<BadgeStatus, string> = {
  APPLIED: 'bg-info-soft text-info',
  UNDER_REVIEW: 'bg-warning-soft text-warning',
  SHORTLISTED: 'bg-accent-soft text-accent-text',
  INTERVIEW: 'bg-info-soft text-info',
  OFFERED: 'bg-accent-soft text-accent-text',
  HIRED: 'bg-success-soft text-success',
  REJECTED: 'bg-danger-soft text-danger',
  WITHDRAWN: 'bg-page text-muted',
  OPEN: 'bg-success-soft text-success',
  CLOSED: 'bg-page text-muted',
}

export function Badge({ status, className = '' }: BadgeProps) {
  const label = status.replace(/_/g, ' ')

  return (
    <span
      className={`inline-flex min-h-8 items-center rounded-pill px-4 py-2 text-xs font-semibold ${statusClasses[status]} ${className}`}
    >
      {label}
    </span>
  )
}
