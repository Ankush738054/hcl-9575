// Shows application progress as a sleek horizontal segmented bar or terminal state pill.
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
  UNDER_REVIEW: 'Review',
  SHORTLISTED: 'Shortlist',
  INTERVIEW: 'Interview',
  OFFERED: 'Offer',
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
      <div className="flex items-center gap-2">
        <span
          className={`h-1.5 flex-1 rounded-full ${
            status === 'REJECTED' ? 'bg-danger/40' : 'bg-surface-muted'
          }`}
          aria-hidden="true"
        />
        <span
          className={`shrink-0 text-xs font-bold ${
            status === 'REJECTED' ? 'text-danger' : 'text-muted'
          }`}
        >
          Application {statusLabels[status].toLowerCase()}
        </span>
      </div>
    )
  }

  const currentIndex = progressStatuses.indexOf(status)

  return (
    <ol
      aria-label={`Application progress: ${statusLabels[status]}`}
      className="grid grid-cols-6 gap-2"
    >
      {progressStatuses.map((step, index) => {
        const isCurrent = index === currentIndex
        const isComplete = index < currentIndex

        const barClass = isCurrent
          ? step === 'INTERVIEW' || step === 'OFFERED' || step === 'HIRED'
            ? 'bg-accent'
            : step === 'SHORTLISTED' || step === 'UNDER_REVIEW'
              ? 'bg-lavender'
              : 'bg-ink dark:bg-accent'
          : isComplete
            ? 'bg-ink/75 dark:bg-ink-fg/70'
            : 'bg-surface-muted'

        return (
          <li
            key={step}
            className="flex min-w-0 flex-col gap-1.5"
            title={statusLabels[step]}
          >
            <span
              aria-current={isCurrent ? 'step' : undefined}
              className={`block h-1.5 w-full rounded-full transition-colors ${barClass}`}
            />
            <span
              className={`truncate text-[10px] leading-3 sm:text-[11px] ${
                isCurrent ? 'font-extrabold text-text' : 'font-medium text-muted'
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
