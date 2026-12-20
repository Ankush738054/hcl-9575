// Renders the prominent dual-field search form without making network calls.
import { useEffect, useState, type FormEvent } from 'react'
import { MapPin, Search } from 'lucide-react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

export type JobSearchValues = {
  query: string
  location: string
}

export type JobSearchBarProps = {
  onSearch?: (values: JobSearchValues) => void
  initialValues?: JobSearchValues
  className?: string
}

export function JobSearchBar({
  onSearch,
  initialValues,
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
      className={`grid items-end gap-6 rounded-card border border-border bg-surface p-6 shadow-soft md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] ${className}`}
      onSubmit={handleSubmit}
    >
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-4 text-muted"
          size={20}
        />
        <Input
          id="job-search-query"
          label="What are you looking for?"
          aria-label="Job title, skills, or company"
          autoComplete="off"
          className="pl-12"
          placeholder="Job title, skills, or company"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="relative">
        <MapPin
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-4 text-muted"
          size={20}
        />
        <Input
          id="job-search-location"
          label="Where?"
          aria-label="City or remote"
          autoComplete="off"
          className="pl-12"
          placeholder="City or remote"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
        />
      </div>
      <Button className="w-full md:w-auto" size="md" type="submit">
        <Search aria-hidden="true" size={18} />
        Search
      </Button>
    </form>
  )
}
