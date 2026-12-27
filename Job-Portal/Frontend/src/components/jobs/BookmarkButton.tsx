// Renders an accessible bookmark toggle button that stops event bubbling into cards.
import { Bookmark } from 'lucide-react'
import type { MouseEvent } from 'react'

export type BookmarkButtonProps = {
  saved: boolean
  loading?: boolean
  jobTitle?: string
  onToggle: () => void
  className?: string
}

export function BookmarkButton({
  saved,
  loading = false,
  jobTitle,
  onToggle,
  className = '',
}: BookmarkButtonProps) {
  const label = saved
    ? `Remove ${jobTitle ?? 'job'} from saved jobs`
    : `Save ${jobTitle ?? 'job'}`

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    event.stopPropagation()
    if (!loading) {
      onToggle()
    }
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={saved}
      disabled={loading}
      title={saved ? 'Unsave job' : 'Save job'}
      onClick={handleClick}
      className={`inline-grid size-9 shrink-0 cursor-pointer place-items-center rounded-pill border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-60 ${
        saved
          ? 'border-accent bg-accent text-accent-fg hover:bg-accent-hover'
          : 'border-transparent bg-transparent text-muted hover:border-border hover:bg-surface-muted/70 hover:text-text'
      } ${className}`}
    >
      <Bookmark
        aria-hidden="true"
        size={17}
        fill={saved ? 'currentColor' : 'none'}
      />
    </button>
  )
}
