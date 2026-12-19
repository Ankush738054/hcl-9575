// Renders the temporary design-system showcase with local sample content.
import { useCallback, useState } from 'react'
import { BriefcaseBusiness, SearchX } from 'lucide-react'
import type { ApplicationStatus, JobType } from '../types/enums'
import { JobCard } from '../components/jobs/JobCard'
import { JobSearchBar } from '../components/jobs/JobSearchBar'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { CompanyAvatar } from '../components/ui/CompanyAvatar'
import { EmptyState } from '../components/ui/EmptyState'
import { FilterChips } from '../components/ui/FilterChips'
import { Modal } from '../components/ui/Modal'
import { SkillPill } from '../components/ui/SkillPill'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { StatusPill } from '../components/ui/StatusPill'
import { ToastProvider, useToast } from '../components/ui/Toast'

type ShowcaseJob = {
  id: string
  title: string
  companyName: string
  location: string
  jobType: JobType
  salary: string
  skills: string[]
  postedAt: string
  overview: string
  responsibilities: string[]
  requirements: string[]
  companyDescription: string
}

const sampleJobs: ShowcaseJob[] = [
  {
    id: 'frontend-lead',
    title: 'Senior Frontend Engineer',
    companyName: 'Northstar Labs',
    location: 'Bengaluru, Karnataka',
    jobType: 'FULL_TIME',
    salary: '₹ 18-24 LPA',
    skills: ['React', 'TypeScript', 'Design systems'],
    postedAt: '2d ago',
    overview:
      'Join a small product team building thoughtful tools for modern teams. You will shape core workflows and help set a high bar for frontend craft.',
    responsibilities: [
      'Build accessible, reliable product experiences in React and TypeScript.',
      'Partner with design and product to refine ideas into clear interfaces.',
      'Improve shared patterns and frontend performance across the app.',
    ],
    requirements: [
      '5+ years building production web applications.',
      'Strong experience with React, TypeScript, and component systems.',
      'A thoughtful approach to quality, collaboration, and product details.',
    ],
    companyDescription:
      'Northstar Labs is an independent product studio working with teams across India.',
  },
  {
    id: 'backend-engineer',
    title: 'Backend Engineer',
    companyName: 'Fieldnote Technologies',
    location: 'Hyderabad, Telangana',
    jobType: 'FULL_TIME',
    salary: '₹ 14-20 LPA',
    skills: ['Java', 'Spring Boot', 'PostgreSQL'],
    postedAt: '1d ago',
    overview:
      'Help build dependable services for a growing collaboration platform and work closely with product-minded engineers.',
    responsibilities: [
      'Design and maintain APIs and backend services.',
      'Improve service reliability, observability, and data access patterns.',
      'Work with frontend and product teams on end-to-end features.',
    ],
    requirements: [
      '3+ years of backend development experience.',
      'Comfortable with Java, relational databases, and API design.',
      'Clear communication and a practical approach to problem solving.',
    ],
    companyDescription:
      'Fieldnote Technologies builds collaboration software for distributed teams.',
  },
  {
    id: 'product-designer',
    title: 'Product Designer',
    companyName: 'Common Thread',
    location: 'Mumbai, Maharashtra',
    jobType: 'FULL_TIME',
    salary: '₹ 12-18 LPA',
    skills: ['Product design', 'Figma', 'Research'],
    postedAt: '3d ago',
    overview:
      'Make complex workflows feel simple. This role brings research, interaction design, and visual craft together.',
    responsibilities: [
      'Shape user journeys from early concepts through polished delivery.',
      'Use customer feedback and research to guide design decisions.',
      'Create clear specifications and reusable design patterns.',
    ],
    requirements: [
      'A portfolio showing thoughtful product design work.',
      'Experience collaborating with engineers and product managers.',
      'Strong interaction design and communication skills.',
    ],
    companyDescription:
      'Common Thread makes practical software for independent businesses.',
  },
  {
    id: 'data-analyst',
    title: 'Data Analyst',
    companyName: 'Monsoon Metrics',
    location: 'Pune, Maharashtra',
    jobType: 'FULL_TIME',
    salary: '₹ 8-12 LPA',
    skills: ['SQL', 'Python', 'Analytics'],
    postedAt: '4d ago',
    overview:
      'Turn product and operations data into clear, useful insights for teams making everyday decisions.',
    responsibilities: [
      'Build trusted reporting and answer high-impact business questions.',
      'Work with teams to define metrics and improve data quality.',
      'Present findings in a clear, actionable way.',
    ],
    requirements: [
      '2+ years working with analytics or business intelligence.',
      'Strong SQL skills and practical experience with Python.',
      'Ability to explain data clearly to different audiences.',
    ],
    companyDescription:
      'Monsoon Metrics helps growing businesses make confident decisions with data.',
  },
  {
    id: 'frontend-intern',
    title: 'Frontend Developer Intern',
    companyName: 'Daybreak Finance',
    location: 'Remote, India',
    jobType: 'INTERNSHIP',
    salary: '₹ 4-6 LPA',
    skills: ['JavaScript', 'React', 'CSS'],
    postedAt: '5d ago',
    overview:
      'Learn alongside a supportive product team while helping deliver useful customer-facing features.',
    responsibilities: [
      'Build and polish responsive web interfaces with the team.',
      'Take part in code reviews and learn established engineering practices.',
      'Help identify small usability and quality improvements.',
    ],
    requirements: [
      'Comfort with JavaScript, HTML, and CSS fundamentals.',
      'Some hands-on experience with React through projects or coursework.',
      'Curiosity, care for details, and a willingness to learn.',
    ],
    companyDescription:
      'Daybreak Finance builds straightforward financial tools for everyday use.',
  },
  {
    id: 'platform-engineer',
    title: 'Platform Engineer',
    companyName: 'Plainview Systems',
    location: 'Chennai, Tamil Nadu',
    jobType: 'FULL_TIME',
    salary: '₹ 16-22 LPA',
    skills: ['AWS', 'Kubernetes', 'Observability'],
    postedAt: '6d ago',
    overview:
      'Create reliable platform foundations that help product teams ship safely and move with confidence.',
    responsibilities: [
      'Improve cloud infrastructure, deployment workflows, and tooling.',
      'Build clear observability and operational practices.',
      'Partner with engineers to remove friction from delivery.',
    ],
    requirements: [
      'Experience supporting production cloud infrastructure.',
      'Working knowledge of containers and infrastructure automation.',
      'A focus on reliability, security, and developer experience.',
    ],
    companyDescription:
      'Plainview Systems creates dependable infrastructure for digital products.',
  },
]

const applicationStatuses: ApplicationStatus[] = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW',
  'OFFERED',
  'HIRED',
  'REJECTED',
  'WITHDRAWN',
]

function ShowcaseContent() {
  const [selectedJobId, setSelectedJobId] = useState(sampleJobs[0].id)
  const [filters, setFilters] = useState(['Remote', 'Java'])
  const [modalOpen, setModalOpen] = useState(false)
  const selectedJob =
    sampleJobs.find((job) => job.id === selectedJobId) ?? sampleJobs[0]
  const { showToast } = useToast()

  const closeModal = useCallback(() => setModalOpen(false), [])

  const removeFilter = (filterToRemove: string) => {
    setFilters((current) => current.filter((filter) => filter !== filterToRemove))
  }

  return (
    <div className="min-h-screen">
      <section className="relative isolate overflow-hidden border-b border-border bg-surface">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full text-dot opacity-50"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern
              id="hero-dot-grid"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="2" cy="2" r="1" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hero-dot-grid)" />
        </svg>
        <PageContainer className="relative py-16 sm:py-24">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.12em] text-accent-text">
            A better way to find your next role
          </p>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-text sm:text-5xl lg:text-6xl">
            Find work that moves you{' '}
            <span className="text-accent-text">forward.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-muted">
            Explore thoughtful opportunities from teams doing meaningful work.
            Find a role that fits where you want to go next.
          </p>

          <JobSearchBar className="mt-12 max-w-5xl" />

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <span className="text-sm font-semibold text-muted">
              Popular searches
            </span>
            <div className="flex flex-wrap gap-2">
              <SkillPill>Remote</SkillPill>
              <SkillPill>Java</SkillPill>
              <SkillPill>Frontend</SkillPill>
              <SkillPill>Internship</SkillPill>
            </div>
          </div>
        </PageContainer>
      </section>

      <PageContainer className="space-y-20 py-16 sm:py-24">
        <section id="jobs" aria-labelledby="jobs-heading">
          <div className="mb-8">
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.12em] text-accent-text">
              Curated opportunities
            </p>
            <h2
              id="jobs-heading"
              className="text-3xl font-extrabold tracking-tight text-text sm:text-4xl"
            >
              Roles worth a closer look
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted">
              A small sample of teams looking for thoughtful people to join
              them.
            </p>
          </div>

          <FilterChips
            filters={filters}
            onRemove={removeFilter}
            onClearAll={() => setFilters([])}
          />

          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
            <div className="space-y-4" aria-label="Sample job listings">
              {sampleJobs.map((job) => (
                <JobCard
                  key={job.id}
                  title={job.title}
                  companyName={job.companyName}
                  location={job.location}
                  jobType={job.jobType}
                  salary={job.salary}
                  skills={job.skills}
                  postedAt={job.postedAt}
                  selected={selectedJob.id === job.id}
                  onClick={() => setSelectedJobId(job.id)}
                />
              ))}
            </div>

            <aside
              aria-label={`${selectedJob.title} details`}
              className="min-w-0"
            >
              <Card className="overflow-visible">
                <div className="sticky top-20 z-10 -mx-6 -mt-6 mb-8 rounded-t-card border-b border-border bg-surface px-6 py-6">
                  <div className="flex items-start gap-4">
                    <CompanyAvatar
                      companyName={selectedJob.companyName}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="mb-2 text-xs font-bold uppercase tracking-[0.1em] text-accent-text">
                        {selectedJob.companyName}
                      </p>
                      <h2 className="text-xl font-extrabold leading-7 text-text">
                        {selectedJob.title}
                      </h2>
                      <p className="mt-2 text-sm font-medium text-muted">
                        {selectedJob.location}
                      </p>
                    </div>
                  </div>
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-text">{selectedJob.salary}</p>
                      <p className="mt-2 text-xs font-medium text-muted">
                        Posted {selectedJob.postedAt}
                      </p>
                    </div>
                    <Button type="button">Apply Now</Button>
                  </div>
                </div>

                <div className="space-y-8">
                  <section aria-labelledby="overview-heading">
                    <h3
                      id="overview-heading"
                      className="text-lg font-bold text-text"
                    >
                      Overview
                    </h3>
                    <p className="mt-4 text-sm leading-7 text-muted">
                      {selectedJob.overview}
                    </p>
                  </section>

                  <section aria-labelledby="responsibilities-heading">
                    <h3
                      id="responsibilities-heading"
                      className="text-lg font-bold text-text"
                    >
                      Responsibilities
                    </h3>
                    <ul className="mt-4 list-disc space-y-2 pl-6 text-sm leading-7 text-muted marker:text-accent-text">
                      {selectedJob.responsibilities.map((responsibility) => (
                        <li key={responsibility}>{responsibility}</li>
                      ))}
                    </ul>
                  </section>

                  <section aria-labelledby="requirements-heading">
                    <h3
                      id="requirements-heading"
                      className="text-lg font-bold text-text"
                    >
                      Requirements
                    </h3>
                    <ul className="mt-4 list-disc space-y-2 pl-6 text-sm leading-7 text-muted marker:text-accent-text">
                      {selectedJob.requirements.map((requirement) => (
                        <li key={requirement}>{requirement}</li>
                      ))}
                    </ul>
                  </section>

                  <section
                    aria-labelledby="company-heading"
                    className="rounded-card border border-border bg-page p-6"
                  >
                    <div className="flex items-start gap-4">
                      <CompanyAvatar companyName={selectedJob.companyName} />
                      <div>
                        <h3
                          id="company-heading"
                          className="font-bold text-text"
                        >
                          About {selectedJob.companyName}
                        </h3>
                        <p className="mt-2 text-sm leading-7 text-muted">
                          {selectedJob.companyDescription}
                        </p>
                      </div>
                    </div>
                  </section>
                </div>
              </Card>
            </aside>
          </div>
        </section>

        <section aria-labelledby="components-heading">
          <div className="mb-8">
            <p className="mb-4 text-sm font-bold uppercase tracking-[0.12em] text-accent-text">
              Interface states
            </p>
            <h2
              id="components-heading"
              className="text-3xl font-extrabold tracking-tight text-text sm:text-4xl"
            >
              The details that make it work
            </h2>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            <Card>
              <h3 className="text-lg font-bold text-text">Loading jobs</h3>
              <p className="mt-2 text-sm leading-7 text-muted">
                A quiet placeholder while listings are loading.
              </p>
              <div className="mt-6 space-y-4">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </div>
            </Card>

            <div className="space-y-8">
              <Card>
                <h3 className="mb-6 text-lg font-bold text-text">
                  Application statuses
                </h3>
                <div className="flex flex-wrap gap-4">
                  {applicationStatuses.map((status) => (
                    <StatusPill key={status} status={status} />
                  ))}
                </div>
              </Card>

              <Card>
                <EmptyState
                  icon={<SearchX aria-hidden="true" size={20} />}
                  title="No roles match these filters"
                  text="Try removing a filter or broadening your search to see more opportunities."
                />
              </Card>

              <Card>
                <div className="flex items-start gap-4">
                  <span className="inline-grid size-12 shrink-0 place-items-center rounded-control border border-border bg-page text-accent-text">
                    <BriefcaseBusiness aria-hidden="true" size={20} />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-text">
                      Try the interactive states
                    </h3>
                    <p className="mt-2 text-sm leading-7 text-muted">
                      These controls are visual examples only; nothing is sent
                      to a server.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-4">
                      <Button
                        variant="secondary"
                        type="button"
                        onClick={() => setModalOpen(true)}
                      >
                        Preview modal
                      </Button>
                      <Button
                        type="button"
                        onClick={() =>
                          showToast('Your saved preferences are up to date.')
                        }
                      >
                        Preview toast
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </section>
      </PageContainer>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title="A small modal preview"
        description="A focused, accessible dialog using the same neutral surfaces and borders."
      >
        <p className="text-sm leading-7 text-muted">
          This temporary dialog demonstrates the shared modal component. It
          does not submit data or make a network request.
        </p>
        <div className="mt-8 flex justify-end">
          <Button type="button" onClick={closeModal}>
            Close
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function ShowcasePage() {
  return (
    <ToastProvider>
      <ShowcaseContent />
    </ToastProvider>
  )
}

export default ShowcasePage
