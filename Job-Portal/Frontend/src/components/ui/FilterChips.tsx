// Lists removable applied filter pills and provides a clear-all action.
import { X } from 'lucide-react'

export type FilterChipsProps = {
  filters: string[]
  onRemove: (filter: string) => void
  onClearAll: () => void
}

export function FilterChips({
  filters,
  onRemove,
  onClearAll,
}: FilterChipsProps) {
  if (filters.length === 0) {
    return null
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((filter, index) => (
          <span
            key={`${filter}-${index}`}
            className="inline-flex min-h-9 items-center gap-2 rounded-pill border border-border bg-surface py-1.5 pl-3.5 pr-1.5 text-xs font-semibold text-text"
          >
            {filter}
            <button
              type="button"
              aria-label={`Remove ${filter} filter`}
              className="inline-grid size-5 cursor-pointer place-items-center rounded-pill bg-surface-muted text-muted transition-colors duration-150 hover:bg-ink hover:text-page focus-visible:outline-2 focus-visible:outline-accent"
              onClick={() => onRemove(filter)}
            >
              <X aria-hidden="true" size={12} />
            </button>
          </span>
        ))}
      </div>
      <button
        type="button"
        className="cursor-pointer text-xs font-bold text-text underline decoration-accent decoration-2 underline-offset-4 transition-colors duration-150 hover:text-accent-text focus-visible:outline-2 focus-visible:outline-accent"
        onClick={onClearAll}
      >
        Clear all
      </button>
    </div>
  )
}
