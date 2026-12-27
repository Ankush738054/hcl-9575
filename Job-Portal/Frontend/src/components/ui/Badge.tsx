// Displays application and job statuses with crisp RozgarHub accent pill colors.
import type { ApplicationStatus, JobStatus } from '../../types/enums'

export type BadgeStatus = ApplicationStatus | JobStatus

export type BadgeProps = {
  status: BadgeStatus
  className?: string
}

const statusClasses: Record<BadgeStatus, string> = {
  APPLIED: 'bg-surface-muted text-text',
  UNDER_REVIEW: 'bg-lavender-soft text-info',
  SHORTLISTED: 'bg-lavender text-lavender-ink',
  INTERVIEW: 'bg-accent text-accent-fg',
  OFFERED: 'bg-ink-surface text-ink-fg dark:bg-accent-light dark:text-ink-surface',
  HIRED: 'bg-success-soft text-success',
  REJECTED: 'bg-danger-soft text-danger',
  WITHDRAWN: 'bg-surface-muted text-muted',
  OPEN: 'bg-success-soft text-success',
  CLOSED: 'bg-surface-muted text-muted',
}

export function Badge({ status, className = '' }: BadgeProps) {
  const label = status.replace(/_/g, ' ')

  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-pill px-3.5 py-1 text-xs font-bold capitalize tracking-tight ${statusClasses[status]} ${className}`}
    >
      {label.toLowerCase()}
    </span>
  )
}
