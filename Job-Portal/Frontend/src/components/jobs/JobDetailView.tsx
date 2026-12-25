// Presents a job's backend-provided details, company media, and an optional application action.
import { useEffect, useState, type ReactNode } from 'react'
import {
  Banknote,
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  MapPin,
} from 'lucide-react'
import type { JobResponse } from '../../types/job'
import { formatSalary } from '../../utils/formatSalary'
import { resolveApiUrl } from '../../utils/resolveApiUrl'
import { splitSkills } from '../../utils/splitSkills'
import { timeAgo } from '../../utils/timeAgo'
import { Badge } from '../ui/Badge'
import { CompanyAvatar } from '../ui/CompanyAvatar'
import { SkillPill } from '../ui/SkillPill'

export type JobDetailViewProps = {
  job: JobResponse
  actionSlot?: ReactNode
}

function formatDeadline(deadline: string | null): string {
  if (!deadline) {
    return 'Not specified'
  }

  const [year, month, day] = deadline.split('-').map(Number)
  const date = new Date(year, month - 1, day)

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

function DetailItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2 text-sm text-muted">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-2 break-words text-sm font-semibold text-text">{value}</p>
    </div>
  )
}

export function JobDetailView({ job, actionSlot }: JobDetailViewProps) {
  const skills = splitSkills(job.skillsRequired)
  const coverUrl = resolveApiUrl(`/api/v1/companies/${job.companyId}/cover`)
  const [coverFailed, setCoverFailed] = useState(false)

  useEffect(() => {
    setCoverFailed(false)
  }, [coverUrl])

  return (
    <article className="space-y-6">
      <header className="overflow-hidden rounded-card border border-border bg-surface">
        {coverUrl && !coverFailed && (
          <img
            src={coverUrl}
            alt={`${job.companyName} cover`}
            className="h-40 w-full border-b border-border object-cover sm:h-52"
            onError={() => setCoverFailed(true)}
          />
        )}
        <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-start sm:p-8">
          <CompanyAvatar
            companyName={job.companyName}
            logoUrl={job.companyLogoUrl}
            size="lg"
            className="shrink-0 text-lg"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-pill border border-border bg-page px-4 py-2 text-xs font-semibold text-muted">
                {job.jobType.replace(/_/g, ' ')}
              </span>
              {job.status === 'CLOSED' && <Badge status="CLOSED" />}
            </div>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-text sm:text-3xl">
              {job.title}
            </h1>
            <p className="mt-2 text-base font-medium text-muted">
              {job.companyName}
            </p>
            <p className="mt-3 inline-flex items-center gap-2 text-sm text-muted">
              <MapPin aria-hidden="true" size={16} />
              {job.location}
            </p>
          </div>
          {actionSlot}
        </div>
      </header>

      <section
        aria-label="Job information"
        className="grid grid-cols-2 gap-6 rounded-card border border-border bg-surface p-6 sm:grid-cols-3 sm:p-8"
      >
        <DetailItem
          icon={<MapPin aria-hidden="true" size={16} />}
          label="Location"
          value={job.location}
        />
        <DetailItem
          icon={<BriefcaseBusiness aria-hidden="true" size={16} />}
          label="Job type"
          value={job.jobType.replace(/_/g, ' ')}
        />
        <DetailItem
          icon={<Banknote aria-hidden="true" size={16} />}
          label="Salary"
          value={formatSalary(job.salaryMin, job.salaryMax)}
        />
        <DetailItem
          icon={<Clock3 aria-hidden="true" size={16} />}
          label="Experience required"
          value={`${job.experienceRequired} ${
            job.experienceRequired === 1 ? 'year' : 'years'
          }`}
        />
        <DetailItem
          icon={<CalendarDays aria-hidden="true" size={16} />}
          label="Deadline"
          value={formatDeadline(job.deadline)}
        />
        <DetailItem
          icon={<Clock3 aria-hidden="true" size={16} />}
          label="Posted"
          value={timeAgo(job.createdAt)}
        />
      </section>

      {skills.length > 0 && (
        <section
          aria-labelledby="job-skills-heading"
          className="rounded-card border border-border bg-surface p-6 sm:p-8"
        >
          <h2
            id="job-skills-heading"
            className="text-lg font-bold text-text"
          >
            Skills
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {skills.map((skill) => (
              <SkillPill key={skill}>{skill}</SkillPill>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section
          aria-labelledby="job-description-heading"
          className="rounded-card border border-border bg-surface p-6 sm:p-8"
        >
          <h2
            id="job-description-heading"
            className="text-lg font-bold text-text"
          >
            Description
          </h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted">
            {job.description}
          </p>
        </section>

        <aside className="h-fit rounded-card border border-border bg-surface p-6">
          <h2 className="text-lg font-bold text-text">Company</h2>
          <div className="mt-5 flex items-center gap-3">
            <CompanyAvatar
              companyName={job.companyName}
              logoUrl={job.companyLogoUrl}
            />
            <p className="break-words text-sm font-semibold text-text">
              {job.companyName}
            </p>
          </div>
        </aside>
      </div>
    </article>
  )
}
