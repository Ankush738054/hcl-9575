// Renders the prominent pill-shaped dual-field search bar matching RozgarHub references.
import { useEffect, useState, type FormEvent } from 'react'
import { MapPin, Search } from 'lucide-react'

export type JobSearchValues = {
  query: string
  location: string
}

export type JobSearchBarProps = {
  onSearch?: (values: JobSearchValues) => void
  initialValues?: JobSearchValues
  submitLabel?: string
  className?: string
}

export function JobSearchBar({
  onSearch,
  initialValues,
  submitLabel = 'Search jobs',
  className = '',
}: JobSearchBarProps) {
  const [query, setQuery] = useState(initialValues?.query ?? '')
  const [location, setLocation] = useState(initialValues?.location ?? '')

  useEffect(() => {
    if (initialValues) {
      setQuery(initialValues.query)
      setLocation(initialValues.location)
    }
  }, [initialValues?.query, initialValues?.location])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSearch?.({ query: query.trim(), location: location.trim() })
  }

  return (
    <form
      className={`flex flex-col gap-2 rounded-[24px] border border-border bg-surface p-2 shadow-soft transition-shadow focus-within:border-text/40 focus-within:shadow-float md:flex-row md:items-center md:rounded-pill md:p-2 ${className}`}
      onSubmit={handleSubmit}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-2 md:py-1.5">
        <Search aria-hidden="true" className="shrink-0 text-muted" size={18} />
        <label htmlFor="job-search-query" className="sr-only">
          Job title, skills, or company
        </label>
        <input
          id="job-search-query"
          type="text"
          autoComplete="off"
          placeholder="Job title or skill, e.g. React"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="w-full bg-transparent text-sm font-medium text-text placeholder:text-muted focus:outline-none"
        />
      </div>

      <span
        aria-hidden="true"
        className="hidden h-7 w-px shrink-0 bg-border md:block"
      />
      <span
        aria-hidden="true"
        className="mx-3 h-px bg-border md:hidden"
      />

      <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-2 md:py-1.5">
        <MapPin aria-hidden="true" className="shrink-0 text-muted" size={18} />
        <label htmlFor="job-search-location" className="sr-only">
          City or remote
        </label>
        <input
          id="job-search-location"
          type="text"
          autoComplete="off"
          placeholder="City or remote"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          className="w-full bg-transparent text-sm font-medium text-text placeholder:text-muted focus:outline-none"
        />
      </div>

      <button
        type="submit"
        className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-ink px-7 text-sm font-bold text-page transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:bg-accent dark:text-accent-fg md:h-12"
      >
        {submitLabel}
      </button>
    </form>
  )
}
