// Renders a warm loading placeholder shaped like a job listing card.
export type SkeletonCardProps = {
  className?: string
}

export function SkeletonCard({ className = '' }: SkeletonCardProps) {
  return (
    <article
      aria-label="Loading job listing"
      className={`rounded-card border border-border bg-surface p-6 ${className}`}
      role="status"
    >
      <span className="sr-only">Loading job listing</span>
      <div aria-hidden="true" className="animate-pulse">
        <div className="flex items-start gap-4">
          <div className="size-12 rounded-[14px] bg-surface-muted" />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="h-4 w-3/4 rounded-pill bg-surface-muted" />
            <div className="h-3.5 w-1/2 rounded-pill bg-surface-muted/70" />
          </div>
        </div>
        <div className="mt-5 h-3.5 w-2/3 rounded-pill bg-surface-muted/70" />
        <div className="mt-4 flex gap-2">
          <div className="h-7 w-18 rounded-pill bg-surface-muted/80" />
          <div className="h-7 w-22 rounded-pill bg-surface-muted/80" />
          <div className="h-7 w-14 rounded-pill bg-surface-muted/80" />
        </div>
      </div>
    </article>
  )
}
