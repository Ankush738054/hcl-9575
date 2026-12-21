// Shows application progress or a terminal rejected/withdrawn state.
import type { ApplicationStatus } from '../../types/enums'

const progressStatuses: ApplicationStatus[] = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW',
  'OFFERED',
  'HIRED',
]

const statusLabels: Record<ApplicationStatus, string> = {
  APPLIED: 'Applied',
  UNDER_REVIEW: 'Under review',
  SHORTLISTED: 'Shortlisted',
  INTERVIEW: 'Interview',
  OFFERED: 'Offered',
  HIRED: 'Hired',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
}

type StatusStepperProps = {
  status: ApplicationStatus
}

export function StatusStepper({ status }: StatusStepperProps) {
  if (status === 'REJECTED' || status === 'WITHDRAWN') {
    return (
      <span
        className={`inline-flex rounded-pill border px-3 py-1 text-xs font-semibold ${
          status === 'REJECTED'
            ? 'border-danger/20 bg-danger-soft text-danger'
            : 'border-border bg-page text-muted'
        }`}
      >
        {statusLabels[status]}
      </span>
    )
  }

  const currentIndex = progressStatuses.indexOf(status)

  return (
    <ol
      aria-label={`Application progress: ${statusLabels[status]}`}
      className="grid grid-cols-6 gap-1"
    >
      {progressStatuses.map((step, index) => {
        const isCurrent = index === currentIndex
        const isComplete = index < currentIndex

        return (
          <li
            key={step}
            className="flex min-w-0 flex-col items-center text-center"
            title={statusLabels[step]}
          >
            <span
              aria-current={isCurrent ? 'step' : undefined}
              className={`inline-grid size-5 place-items-center rounded-pill border text-[10px] font-bold ${
                isCurrent
                  ? 'border-accent bg-accent text-accent-fg'
                  : isComplete
                    ? 'border-success-soft bg-success-soft text-success'
                    : 'border-border bg-page text-muted'
              }`}
            >
              {index + 1}
            </span>
            <span
              className={`mt-1 w-full truncate text-[9px] leading-3 ${
                isCurrent ? 'font-bold text-accent-text' : 'text-muted'
              }`}
            >
              {statusLabels[step]}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
