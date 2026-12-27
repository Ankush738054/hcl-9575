// Presents a job's backend-provided details in full-page or sticky preview layouts.
import { useEffect, useState, type ReactNode } from 'react'
import {
  Banknote,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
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
  variant?: 'full' | 'preview'
}

function formatDeadline(deadline: string | null): string {
  if (!deadline) {
    return 'Not specified'
  }

  const [year, month, day] = deadline.split('-').map(Number)
  const date = new Date(year, month - 1, day)

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

function formatJobType(jobType: JobResponse['jobType']): string {
  return jobType
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('-')
}

function formatPostedLabel(dateString: string): string {
  const relative = timeAgo(dateString)
  return relative.toLowerCase().startsWith('posted ')
    ? relative
    : `Posted ${relative}`
}

function MetaPill({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-pill bg-surface-muted/85 px-3 py-1.5 text-xs font-semibold text-text">
      {icon}
      {text}
    </span>
  )
}

export function JobDetailView({
  job,
  actionSlot,
  variant = 'full',
}: JobDetailViewProps) {
  const skills = splitSkills(job.skillsRequired)
  const coverUrl = resolveApiUrl(`/api/v1/companies/${job.companyId}/cover`)
  const [coverFailed, setCoverFailed] = useState(false)
  const salaryLabel = formatSalary(job.salaryMin, job.salaryMax)
  const hasSalary = job.salaryMin != null || job.salaryMax != null
  const postedLabel = formatPostedLabel(job.createdAt)

  useEffect(() => {
    setCoverFailed(false)
  }, [coverUrl])

  if (variant === 'preview') {
    return (
      <article className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <CompanyAvatar
            companyName={job.companyName}
            logoUrl={job.companyLogoUrl}
            size="lg"
          />
          <div className="flex items-center gap-2">
            {job.status === 'CLOSED' && <Badge status="CLOSED" />}
            <span className="rounded-pill bg-surface-muted px-3 py-1 text-[11px] font-bold text-text">
              {postedLabel}
            </span>
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-text">
            {job.title}
          </h2>
          <p className="mt-1.5 text-sm font-medium text-muted">{job.companyName}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <MetaPill icon={<MapPin aria-hidden="true" size={13} />} text={job.location} />
          <MetaPill
            icon={<BriefcaseBusiness aria-hidden="true" size={13} />}
            text={formatJobType(job.jobType)}
          />
          {hasSalary ? (
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-accent px-3 py-1.5 text-xs font-extrabold text-accent-fg">
              <Banknote aria-hidden="true" size={13} />
              {salaryLabel}
            </span>
          ) : (
            <MetaPill
              icon={<Banknote aria-hidden="true" size={13} />}
              text={salaryLabel}
            />
          )}
          <MetaPill
            icon={<Clock3 aria-hidden="true" size={13} />}
            text={`${job.experienceRequired} ${job.experienceRequired === 1 ? 'yr' : 'yrs'} exp`}
          />
        </div>

        {actionSlot && <div className="pt-1">{actionSlot}</div>}

        <div className="border-t border-border pt-5">
          <h3 className="text-sm font-extrabold text-text">About the role</h3>
          <p className="mt-2.5 whitespace-pre-line text-sm leading-6 text-muted">
            {job.description}
          </p>
        </div>

        {skills.length > 0 && (
          <div className="border-t border-border pt-5">
            <h3 className="text-sm font-extrabold text-text">Skills required</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {skills.map((skill) => (
                <SkillPill key={skill}>{skill}</SkillPill>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 border-t border-border pt-4 text-xs font-medium text-muted">
          <CalendarDays aria-hidden="true" size={14} />
          <span>Apply by: {formatDeadline(job.deadline)}</span>
        </div>
      </article>
    )
  }

  return (
    <article className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="min-w-0 space-y-5">
        <header className="overflow-hidden rounded-card border border-border bg-surface">
          {coverUrl && !coverFailed && (
            <img
              src={coverUrl}
              alt={`${job.companyName} cover`}
              className="h-44 w-full border-b border-border object-cover sm:h-52"
              onError={() => setCoverFailed(true)}
            />
          )}
          <div className="p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <CompanyAvatar
                companyName={job.companyName}
                logoUrl={job.companyLogoUrl}
                size="lg"
                className="shrink-0 text-lg"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {job.status === 'CLOSED' && <Badge status="CLOSED" />}
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
                  {job.title}
                </h1>
                <p className="mt-2 text-sm font-medium text-muted">
                  {job.companyName} · {postedLabel}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  <MetaPill
                    icon={<MapPin aria-hidden="true" size={13} />}
                    text={job.location}
                  />
                  <MetaPill
                    icon={<BriefcaseBusiness aria-hidden="true" size={13} />}
                    text={formatJobType(job.jobType)}
                  />
                  <MetaPill
                    icon={<Clock3 aria-hidden="true" size={13} />}
                    text={`${job.experienceRequired} ${job.experienceRequired === 1 ? 'year' : 'years'}`}
                  />
                  <MetaPill
                    icon={<CalendarDays aria-hidden="true" size={13} />}
                    text={`Deadline: ${formatDeadline(job.deadline)}`}
                  />
                </div>
              </div>
            </div>
          </div>
        </header>

        <section
          aria-labelledby="job-description-heading"
          className="rounded-card border border-border bg-surface p-6 sm:p-8"
        >
          <h2
            id="job-description-heading"
            className="text-xl font-extrabold tracking-tight text-text"
          >
            About the role
          </h2>
          <p className="mt-4 whitespace-pre-line text-[15px] leading-7 text-muted">
            {job.description}
          </p>
        </section>

        {skills.length > 0 && (
          <section
            aria-labelledby="job-skills-heading"
            className="rounded-card border border-border bg-surface p-6 sm:p-8"
          >
            <h2
              id="job-skills-heading"
              className="text-xl font-extrabold tracking-tight text-text"
            >
              What we are looking for
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {skills.map((skill) => (
                <SkillPill key={skill}>{skill}</SkillPill>
              ))}
            </div>
          </section>
        )}

        <section
          aria-label="Role overview"
          className="rounded-card border border-border bg-surface p-6 sm:p-8"
        >
          <h2 className="text-xl font-extrabold tracking-tight text-text">
            Quick summary
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            <li className="flex items-start gap-3 rounded-[16px] bg-lavender-soft/75 p-4">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0 text-info" size={18} />
              <div>
                <p className="text-xs font-bold text-muted">Experience</p>
                <p className="mt-0.5 text-sm font-extrabold text-text">
                  {job.experienceRequired} {job.experienceRequired === 1 ? 'year' : 'years'} required
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 rounded-[16px] bg-accent-soft p-4">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0 text-accent-text" size={18} />
              <div>
                <p className="text-xs font-bold text-muted">Employment type</p>
                <p className="mt-0.5 text-sm font-extrabold text-text">
                  {formatJobType(job.jobType)}
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 rounded-[16px] bg-pink-soft p-4">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0 text-pink-text" size={18} />
              <div>
                <p className="text-xs font-bold text-muted">Location</p>
                <p className="mt-0.5 text-sm font-extrabold text-text">
                  {job.location}
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 rounded-[16px] bg-surface-muted/85 p-4">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0 text-text" size={18} />
              <div>
                <p className="text-xs font-bold text-muted">Application deadline</p>
                <p className="mt-0.5 text-sm font-extrabold text-text">
                  {formatDeadline(job.deadline)}
                </p>
              </div>
            </li>
          </ul>
        </section>
      </div>

      <aside className="space-y-5 lg:sticky lg:top-24">
        <div className="dark-bento-glow rounded-card border border-ink-border p-6 text-ink-fg shadow-soft">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-muted">
            Salary
          </p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-accent-light sm:text-3xl">
            {salaryLabel}
          </p>
          <p className="mt-1.5 text-xs font-medium text-ink-muted">
            {job.deadline ? `Apply by ${formatDeadline(job.deadline)}` : 'Rolling applications'}
          </p>

          {actionSlot && <div className="mt-6">{actionSlot}</div>}
        </div>

        <div className="rounded-card border border-border bg-surface p-6">
          <h2 className="text-base font-extrabold tracking-tight text-text">
            About {job.companyName}
          </h2>
          <div className="mt-4 flex items-center gap-3">
            <CompanyAvatar
              companyName={job.companyName}
              logoUrl={job.companyLogoUrl}
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-text">
                {job.companyName}
              </p>
              <p className="truncate text-xs font-medium text-muted">
                {job.location}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </article>
  )
}
