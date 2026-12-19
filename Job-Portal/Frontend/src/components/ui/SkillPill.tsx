// Displays a neutral, compact label for a job skill or filter.
export type SkillPillProps = {
  children: string
  className?: string
}

export function SkillPill({ children, className = '' }: SkillPillProps) {
  return (
    <span
      className={`inline-flex min-h-8 items-center rounded-pill border border-border bg-surface px-4 py-2 text-xs font-medium text-muted ${className}`}
    >
      {children}
    </span>
  )
}
