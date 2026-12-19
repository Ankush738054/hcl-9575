// Lists removable applied filters and provides a clear-all action.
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
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((filter, index) => (
          <span
            key={`${filter}-${index}`}
            className="inline-flex min-h-10 items-center gap-2 rounded-pill border border-border bg-surface py-2 pl-4 pr-2 text-sm font-medium text-text"
          >
            {filter}
            <button
              type="button"
              aria-label={`Remove ${filter} filter`}
              className="inline-grid size-6 place-items-center rounded-pill text-muted transition-colors duration-150 hover:bg-page hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
              onClick={() => onRemove(filter)}
            >
              <X aria-hidden="true" size={14} />
            </button>
          </span>
        ))}
      </div>
      <button
        type="button"
        className="text-sm font-semibold text-muted underline-offset-4 transition-colors duration-150 hover:text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-accent"
        onClick={onClearAll}
      >
        Clear all
      </button>
    </div>
  )
}
