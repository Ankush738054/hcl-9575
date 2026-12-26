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
      className={`inline-grid size-10 shrink-0 place-items-center rounded-control border transition-[background-color,border-color,color,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60 ${
        saved
          ? 'border-accent bg-accent-soft text-accent-text hover:bg-page'
          : 'border-border bg-surface text-muted hover:border-accent hover:bg-page hover:text-accent-text'
      } ${className}`}
    >
      <Bookmark
        aria-hidden="true"
        size={18}
        fill={saved ? 'currentColor' : 'none'}
      />
    </button>
  )
}
