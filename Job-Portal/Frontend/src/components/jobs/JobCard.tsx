// Displays a selectable job summary without save or bookmark controls.
import { MapPin } from 'lucide-react'
import type { JobType } from '../../types/enums'
import { CompanyAvatar } from '../ui/CompanyAvatar'
import { SkillPill } from '../ui/SkillPill'

export type JobCardProps = {
  title: string
  companyName: string
  location: string
  jobType: JobType
  salary: string
  skills: string[]
  postedAt?: string
  selected?: boolean
  onClick?: () => void
}

export function JobCard({
  title,
  companyName,
  location,
  jobType,
  salary,
  skills,
  postedAt = '2d ago',
  selected = false,
  onClick,
}: JobCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`group relative flex w-full flex-col overflow-hidden rounded-card border bg-surface p-6 text-left transition-[background-color,border-color,color] duration-150 hover:-translate-y-0.5 hover:border-accent hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${selected ? 'border-accent' : 'border-border'}`}
      onClick={onClick}
    >
      {selected && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1 bg-accent"
        />
      )}
      <div className="flex w-full items-start gap-4">
        <CompanyAvatar companyName={companyName} />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-base font-bold leading-6 text-text transition-colors duration-150 group-hover:text-accent-text">
            {title}
          </h3>
          <p className="mt-2 truncate text-sm font-medium text-muted">
            {companyName}
          </p>
        </div>
      </div>

      <div className="mt-6 flex w-full flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
        <span className="inline-flex items-center gap-2">
          <MapPin aria-hidden="true" size={16} />
          {location}
        </span>
        <span className="rounded-pill border border-border bg-page px-4 py-2 text-xs font-semibold text-muted">
          {jobType.replace(/_/g, ' ')}
        </span>
      </div>

      <div className="mt-6 flex w-full flex-wrap items-center justify-between gap-4">
        <span className="text-sm font-bold text-text">{salary}</span>
        <span className="text-xs font-medium text-muted">Posted {postedAt}</span>
      </div>

      <div className="mt-6 flex w-full flex-wrap gap-2">
        {skills.slice(0, 3).map((skill) => (
          <SkillPill key={skill}>{skill}</SkillPill>
        ))}
      </div>
    </button>
  )
}
