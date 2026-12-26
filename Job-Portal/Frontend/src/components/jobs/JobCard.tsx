// Displays a selectable job summary without save or bookmark controls.
import { MapPin } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { JobType } from '../../types/enums'
import type { JobResponse } from '../../types/job'
import { formatSalary } from '../../utils/formatSalary'
import { splitSkills } from '../../utils/splitSkills'
import { timeAgo } from '../../utils/timeAgo'
import { CompanyAvatar } from '../ui/CompanyAvatar'
import { SkillPill } from '../ui/SkillPill'
import { BookmarkButton } from './BookmarkButton'

type JobDataProps = {
  job: JobResponse
  selected?: boolean
  onClick?: () => void
  saved?: boolean
  saving?: boolean
  onToggleSave?: () => void
}

type JobPreviewProps = {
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

export type JobCardProps = JobDataProps | JobPreviewProps

function isPastDeadline(deadline: string | null): boolean {
  if (!deadline) {
    return false
  }

  const today = new Date()
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  return deadline < todayString
}

export function JobCard(props: JobCardProps) {
  const navigate = useNavigate()
  const details =
    'job' in props
      ? {
          job: props.job,
          title: props.job.title,
          companyName: props.job.companyName,
          location: props.job.location,
          jobType: props.job.jobType,
          salary: formatSalary(props.job.salaryMin, props.job.salaryMax),
          skills: splitSkills(props.job.skillsRequired),
          postedAt: timeAgo(props.job.createdAt),
        }
      : {
          job: undefined,
          title: props.title,
          companyName: props.companyName,
          location: props.location,
          jobType: props.jobType,
          salary: props.salary,
          skills: props.skills,
          postedAt: props.postedAt ?? '2d ago',
        }
  const selected = props.selected ?? false
  const closed =
    details.job?.status === 'CLOSED' ||
    isPastDeadline(details.job?.deadline ?? null)
  const job = details.job
  const handleClick =
    props.onClick ??
    (job ? () => navigate(`/jobs/${job.id}`) : undefined)
  const showBookmark = 'job' in props && typeof props.onToggleSave === 'function'

  const cardButton = (
    <button
      type="button"
      aria-current={selected ? 'true' : undefined}
      aria-pressed={props.selected === undefined ? undefined : selected}
      className={`group relative flex w-full flex-col overflow-hidden rounded-card border bg-surface p-6 text-left transition-[background-color,border-color,color] duration-150 hover:-translate-y-0.5 hover:border-accent hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${selected ? 'border-accent' : 'border-border'}`}
      onClick={handleClick}
    >
      {selected && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-1 bg-accent"
        />
      )}
      <div className={`flex w-full items-start gap-4 ${showBookmark ? 'pr-12' : ''}`}>
        <CompanyAvatar
          companyName={details.companyName}
          logoUrl={details.job?.companyLogoUrl}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 text-base font-bold leading-6 text-text transition-colors duration-150 group-hover:text-accent-text">
              {details.title}
            </h3>
            {closed && (
              <span className="shrink-0 rounded-pill border border-border bg-page px-3 py-1 text-[10px] font-semibold text-muted">
                Closed
              </span>
            )}
          </div>
          <p className="mt-2 truncate text-sm font-medium text-muted">
            {details.companyName}
          </p>
        </div>
      </div>

      <div className="mt-6 flex w-full flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
        <span className="inline-flex items-center gap-2">
          <MapPin aria-hidden="true" size={16} />
          {details.location}
        </span>
        <span className="rounded-pill border border-border bg-page px-4 py-2 text-xs font-semibold text-muted">
          {details.jobType.replace(/_/g, ' ')}
        </span>
      </div>

      <div className="mt-6 flex w-full flex-wrap items-center justify-between gap-4">
        <span className="text-sm font-bold text-text">{details.salary}</span>
        <span className="text-xs font-medium text-muted">{details.postedAt}</span>
      </div>

      <div className="mt-6 flex w-full flex-wrap gap-2">
        {details.skills.slice(0, 3).map((skill) => (
          <SkillPill key={skill}>{skill}</SkillPill>
        ))}
        {details.skills.length > 3 && (
          <SkillPill>{`+${details.skills.length - 3}`}</SkillPill>
        )}
      </div>
    </button>
  )

  if (!showBookmark || !('onToggleSave' in props) || !props.onToggleSave) {
    return cardButton
  }

  return (
    <div className="relative">
      {cardButton}
      <BookmarkButton
        saved={props.saved ?? false}
        loading={props.saving ?? false}
        jobTitle={details.title}
        onToggle={props.onToggleSave}
        className="absolute right-5 top-5 z-10"
      />
    </div>
  )
}
