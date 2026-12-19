// Provides accessible previous and next controls for paginated data.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from './Button'

export type PaginationProps = {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

export function Pagination({
  page,
  totalPages,
  onChange,
}: PaginationProps) {
  const lastPage = Math.max(0, totalPages)
  const currentPage =
    lastPage === 0 ? 0 : Math.min(Math.max(1, page), lastPage)

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-4"
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={currentPage <= 1}
        onClick={() => onChange(currentPage - 1)}
        aria-label="Go to previous page"
      >
        <ChevronLeft aria-hidden="true" size={16} />
        Previous
      </Button>
      <p className="text-sm text-muted" aria-live="polite">
        Page <span className="font-medium text-text">{currentPage}</span> of{' '}
        {lastPage}
      </p>
      <Button
        variant="secondary"
        size="sm"
        disabled={currentPage === 0 || currentPage >= lastPage}
        onClick={() => onChange(currentPage + 1)}
        aria-label="Go to next page"
      >
        Next
        <ChevronRight aria-hidden="true" size={16} />
      </Button>
    </nav>
  )
}
