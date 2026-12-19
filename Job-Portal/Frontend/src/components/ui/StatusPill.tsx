// Displays application statuses with the specified soft semantic colors.
import type { ApplicationStatus } from '../../types/enums'

export type StatusPillProps = {
  status: ApplicationStatus
  className?: string
}

const statusClasses: Record<ApplicationStatus, string> = {
  APPLIED: 'bg-info-soft text-info',
  UNDER_REVIEW: 'bg-warning-soft text-warning',
  SHORTLISTED: 'bg-accent-soft text-accent-text',
  INTERVIEW: 'bg-info-soft text-info',
  OFFERED: 'bg-accent-soft text-accent-text',
  HIRED: 'bg-success-soft text-success',
  REJECTED: 'bg-danger-soft text-danger',
  WITHDRAWN: 'bg-page text-muted',
}

export function StatusPill({ status, className = '' }: StatusPillProps) {
  return (
    <span
      className={`inline-flex min-h-8 items-center rounded-pill px-4 py-2 text-xs font-semibold ${statusClasses[status]} ${className}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  )
}
