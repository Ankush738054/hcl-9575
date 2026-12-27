// Provides accessible centered pill pagination with numbered buttons.
import { ChevronLeft, ChevronRight } from 'lucide-react'

export type PaginationProps = {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

function getPageItems(currentPage: number, lastPage: number): Array<number | 'ellipsis'> {
  if (lastPage <= 5) {
    return Array.from({ length: lastPage }, (_, idx) => idx + 1)
  }

  const pages: Array<number | 'ellipsis'> = [1]

  if (currentPage > 3) {
    pages.push('ellipsis')
  }

  const start = Math.max(2, currentPage - 1)
  const end = Math.min(lastPage - 1, currentPage + 1)

  for (let p = start; p <= end; p += 1) {
    pages.push(p)
  }

  if (currentPage < lastPage - 2) {
    pages.push('ellipsis')
  }

  pages.push(lastPage)
  return pages
}

export function Pagination({
  page,
  totalPages,
  onChange,
}: PaginationProps) {
  const lastPage = Math.max(0, totalPages)
  const currentPage =
    lastPage === 0 ? 0 : Math.min(Math.max(1, page), lastPage)

  if (lastPage <= 1) {
    return null
  }

  const items = getPageItems(currentPage, lastPage)

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-center gap-2 pt-2"
    >
      <button
        type="button"
        disabled={currentPage <= 1}
        onClick={() => onChange(currentPage - 1)}
        aria-label="Go to previous page"
        className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-pill border border-border bg-surface px-3.5 text-xs font-semibold text-text transition-colors hover:border-text/40 hover:bg-surface-muted/60 disabled:cursor-not-allowed disabled:opacity-45"
      >
        <ChevronLeft aria-hidden="true" size={14} />
        Prev
      </button>

      <div className="flex items-center gap-1.5" aria-live="polite">
        {items.map((item, idx) =>
          item === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-1 text-xs font-semibold text-muted"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === currentPage ? 'page' : undefined}
              onClick={() => onChange(item)}
              className={`inline-grid size-9 cursor-pointer place-items-center rounded-pill border text-xs font-bold transition-colors ${
                item === currentPage
                  ? 'border-ink bg-ink text-page dark:border-accent dark:bg-accent dark:text-accent-fg'
                  : 'border-border bg-surface text-text hover:border-text/40 hover:bg-surface-muted/60'
              }`}
            >
              {item}
            </button>
          ),
        )}
      </div>

      <button
        type="button"
        disabled={currentPage === 0 || currentPage >= lastPage}
        onClick={() => onChange(currentPage + 1)}
        aria-label="Go to next page"
        className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-pill border border-border bg-surface px-3.5 text-xs font-semibold text-text transition-colors hover:border-text/40 hover:bg-surface-muted/60 disabled:cursor-not-allowed disabled:opacity-45"
      >
        Next
        <ChevronRight aria-hidden="true" size={14} />
      </button>
    </nav>
  )
}
