// Displays a compact pill tag for a job skill or category.
export type SkillPillProps = {
  children: string
  className?: string
}

export function SkillPill({ children, className = '' }: SkillPillProps) {
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-pill border border-border bg-surface-muted/65 px-3 py-1 text-xs font-semibold text-text/85 ${className}`}
    >
      {children}
    </span>
  )
}
