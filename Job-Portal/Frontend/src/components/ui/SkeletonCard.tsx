// Renders a neutral loading placeholder shaped like a job listing card.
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
          <div className="size-12 rounded-control bg-border" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-5 w-3/4 rounded-control bg-border" />
            <div className="h-4 w-1/2 rounded-control bg-border/60" />
          </div>
        </div>
        <div className="mt-6 h-4 w-2/3 rounded-control bg-border/60" />
        <div className="mt-4 flex gap-2">
          <div className="h-8 w-20 rounded-pill bg-border/60" />
          <div className="h-8 w-24 rounded-pill bg-border/60" />
          <div className="h-8 w-16 rounded-pill bg-border/60" />
        </div>
      </div>
    </article>
  )
}
