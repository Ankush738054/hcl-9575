// Displays a rounded job summary card with bold selected state and optional bookmark control.
import { BriefcaseBusiness, MapPin } from 'lucide-react'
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
  compact?: boolean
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
  compact?: boolean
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

function formatJobType(jobType: JobType): string {
  return jobType
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('-')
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
  const compact = props.compact ?? false
  const closed =
    details.job?.status === 'CLOSED' ||
    isPastDeadline(details.job?.deadline ?? null)
  const job = details.job
  const handleClick =
    props.onClick ?? (job ? () => navigate(`/jobs/${job.id}`) : undefined)
  const showBookmark = 'job' in props && typeof props.onToggleSave === 'function'

  const cardButton = (
    <button
      type="button"
      aria-current={selected ? 'true' : undefined}
      aria-pressed={props.selected === undefined ? undefined : selected}
      className={`group relative flex w-full cursor-pointer flex-col overflow-hidden rounded-card border bg-surface p-5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        selected
          ? 'border-[1.5px] border-accent shadow-soft'
          : 'border-border hover:border-text/35 hover:shadow-soft'
      }`}
      onClick={handleClick}
    >
      <div className={`flex w-full items-start gap-3.5 ${showBookmark ? 'pr-10' : ''}`}>
        <CompanyAvatar
          companyName={details.companyName}
          logoUrl={details.job?.companyLogoUrl}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 text-[15px] font-extrabold leading-5 tracking-tight text-text transition-colors duration-150 group-hover:text-accent-text">
              {details.title}
            </h3>
            {closed && (
              <span className="shrink-0 rounded-pill bg-surface-muted px-2.5 py-0.5 text-[10px] font-bold text-muted">
                Closed
              </span>
            )}
          </div>
          <p className="mt-1 truncate text-xs font-medium text-muted">
            {details.companyName}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" size={12} />
              {details.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <BriefcaseBusiness aria-hidden="true" size={12} />
              {formatJobType(details.jobType)}
            </span>
          </div>
        </div>
      </div>

      {!compact && details.skills.length > 0 && (
        <div className="mt-4 flex w-full flex-wrap gap-1.5 pl-15.5">
          {details.skills.slice(0, 3).map((skill) => (
            <SkillPill key={skill}>{skill}</SkillPill>
          ))}
          {details.skills.length > 3 && (
            <SkillPill>{`+${details.skills.length - 3}`}</SkillPill>
          )}
        </div>
      )}

      <div className="mt-4 flex w-full items-center justify-between gap-3 pl-15.5">
        <span className="text-sm font-extrabold tracking-tight text-text">
          {details.salary}
        </span>
        <span className="shrink-0 text-[11px] font-medium text-muted">
          {details.postedAt}
        </span>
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
        className="absolute right-4 top-4 z-10"
      />
    </div>
  )
}
