// Displays application statuses with crisp RozgarHub accent pill colors.
import type { ApplicationStatus } from '../../types/enums'

export type StatusPillProps = {
  status: ApplicationStatus
  className?: string
}

const statusClasses: Record<ApplicationStatus, string> = {
  APPLIED: 'bg-surface-muted text-text',
  UNDER_REVIEW: 'bg-lavender-soft text-info',
  SHORTLISTED: 'bg-lavender text-lavender-ink',
  INTERVIEW: 'bg-accent text-accent-fg',
  OFFERED: 'bg-ink-surface text-ink-fg dark:bg-accent-light dark:text-ink-surface',
  HIRED: 'bg-success-soft text-success',
  REJECTED: 'bg-danger-soft text-danger',
  WITHDRAWN: 'bg-surface-muted text-muted',
}

const statusLabels: Record<ApplicationStatus, string> = {
  APPLIED: 'Applied',
  UNDER_REVIEW: 'Screening',
  SHORTLISTED: 'Shortlisted',
  INTERVIEW: 'Interview',
  OFFERED: 'Offer',
  HIRED: 'Hired',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
}

export function StatusPill({ status, className = '' }: StatusPillProps) {
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-pill px-3.5 py-1 text-xs font-bold tracking-tight ${statusClasses[status]} ${className}`}
    >
      {statusLabels[status]}
    </span>
  )
}
