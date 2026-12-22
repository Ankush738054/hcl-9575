// Provides a validated shared form for creating and editing recruiter jobs.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, BriefcaseBusiness } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { createJob, getJobById, updateJob } from '../../api/jobs'
import { toApiError } from '../../api/client'
import { PageContainer } from '../layout/PageContainer'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { ErrorMessage } from '../ui/ErrorMessage'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { SkillsInput } from '../ui/SkillsInput'
import { SkeletonCard } from '../ui/SkeletonCard'
import { Textarea } from '../ui/Textarea'
import { useToast } from '../ui/Toast'
import type { ApiError } from '../../types/api'
import type { JobType } from '../../types/enums'
import type { JobRequest, JobResponse } from '../../types/job'
import { splitSkills } from '../../utils/splitSkills'

const MAX_TITLE_LENGTH = 255
const MAX_DESCRIPTION_LENGTH = 50000
const MAX_LOCATION_LENGTH = 255
const MAX_SKILLS_LENGTH = 1000

const jobTypeOptions: Array<{ value: JobType; label: string }> = [
  { value: 'FULL_TIME', label: 'Full time' },
  { value: 'PART_TIME', label: 'Part time' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'CONTRACT', label: 'Contract' },
]

type JobFormValues = {
  title: string
  description: string
  location: string
  jobType: JobType | ''
  salaryMin: string
  salaryMax: string
  experienceRequired: string
  skillsRequired: string[]
  deadline: string
}

type JobFormErrors = Partial<Record<keyof JobRequest, string>>
type JobFormLoadState =
  | { status: 'ready' }
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'forbidden' }
  | { status: 'error'; message: string }

type JobFormProps = {
  mode: 'create' | 'edit'
  jobId?: number
}

type JobValidation = {
  errors: JobFormErrors
  request: JobRequest | null
}

function emptyForm(): JobFormValues {
  return {
    title: '',
    description: '',
    location: '',
    jobType: '',
    salaryMin: '',
    salaryMax: '',
    experienceRequired: '',
    skillsRequired: [],
    deadline: '',
  }
}

function formFromJob(job: JobResponse): JobFormValues {
  return {
    title: job.title,
    description: job.description,
    location: job.location,
    jobType: job.jobType,
    salaryMin: job.salaryMin === null ? '' : String(job.salaryMin),
    salaryMax: job.salaryMax === null ? '' : String(job.salaryMax),
    experienceRequired: String(job.experienceRequired),
    skillsRequired: splitSkills(job.skillsRequired),
    deadline: job.deadline ?? '',
  }
}

function isJobType(value: string): value is JobType {
  return jobTypeOptions.some((option) => option.value === value)
}

function getTodayLocalDate(): string {
  const today = new Date()
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')
}

function validateJobForm(form: JobFormValues): JobValidation {
  const errors: JobFormErrors = {}
  const title = form.title.trim()
  const description = form.description.trim()
  const location = form.location.trim()
  const experienceRequired = Number(form.experienceRequired)
  const salaryMin =
    form.salaryMin.trim() === '' ? null : Number(form.salaryMin)
  const salaryMax =
    form.salaryMax.trim() === '' ? null : Number(form.salaryMax)

  if (!title) {
    errors.title = 'Title cannot be blank'
  } else if (form.title.length > MAX_TITLE_LENGTH) {
    errors.title = 'Title must not exceed 255 characters'
  }
  if (!description) {
    errors.description = 'Description cannot be blank'
  } else if (form.description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = 'Description must not exceed 50000 characters'
  }
  if (!location) {
    errors.location = 'Location cannot be blank'
  } else if (form.location.length > MAX_LOCATION_LENGTH) {
    errors.location = 'Location must not exceed 255 characters'
  }
  if (!isJobType(form.jobType)) {
    errors.jobType = 'Job type is required'
  }
  if (
    salaryMin !== null &&
    (!Number.isFinite(salaryMin) || salaryMin < 0)
  ) {
    errors.salaryMin = 'Salary cannot be negative'
  }
  if (
    salaryMax !== null &&
    (!Number.isFinite(salaryMax) || salaryMax < 0)
  ) {
    errors.salaryMax = 'Salary cannot be negative'
  }
  if (
    salaryMin !== null &&
    salaryMax !== null &&
    Number.isFinite(salaryMin) &&
    Number.isFinite(salaryMax) &&
    salaryMin > salaryMax
  ) {
    errors.salaryMax = 'Salary maximum must be greater than or equal to minimum'
  }
  if (!form.experienceRequired.trim()) {
    errors.experienceRequired = 'Experience required is required'
  } else if (
    !Number.isInteger(experienceRequired) ||
    experienceRequired < 0
  ) {
    errors.experienceRequired = 'Experience must be a non-negative integer'
  }
  const skillsRequired = form.skillsRequired.join(', ')
  if (skillsRequired.length > MAX_SKILLS_LENGTH) {
    errors.skillsRequired = 'Skills must not exceed 1000 characters'
  }
  if (form.deadline && form.deadline < getTodayLocalDate()) {
    errors.deadline = 'Deadline cannot be in the past'
  }

  if (
    Object.keys(errors).length > 0 ||
    !isJobType(form.jobType) ||
    !Number.isInteger(experienceRequired)
  ) {
    return { errors, request: null }
  }

  return {
    errors,
    request: {
      title,
      description,
      location,
      jobType: form.jobType,
      salaryMin,
      salaryMax,
      experienceRequired,
      skillsRequired: skillsRequired || null,
      deadline: form.deadline || null,
    },
  }
}

function getJobFieldErrors(error: ApiError): JobFormErrors {
  const errors: JobFormErrors = {}

  for (const fieldError of error.fieldErrors ?? []) {
    switch (fieldError.field) {
      case 'title':
        errors.title = fieldError.message
        break
      case 'description':
        errors.description = fieldError.message
        break
      case 'location':
        errors.location = fieldError.message
        break
      case 'jobType':
        errors.jobType = fieldError.message
        break
      case 'salaryMin':
        errors.salaryMin = fieldError.message
        break
      case 'salaryMax':
        errors.salaryMax = fieldError.message
        break
      case 'experienceRequired':
        errors.experienceRequired = fieldError.message
        break
      case 'skillsRequired':
        errors.skillsRequired = fieldError.message
        break
      case 'deadline':
        errors.deadline = fieldError.message
        break
    }
  }

  return errors
}

export function JobForm({ mode, jobId }: JobFormProps) {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [retryCount, setRetryCount] = useState(0)
  const [loadState, setLoadState] = useState<JobFormLoadState>(
    mode === 'create' ? { status: 'ready' } : { status: 'loading' },
  )
  const [isClosed, setIsClosed] = useState(false)
  const [form, setForm] = useState<JobFormValues>(emptyForm)
  const [fieldErrors, setFieldErrors] = useState<JobFormErrors>({})
  const [formError, setFormError] = useState('')
  const [companyMissing, setCompanyMissing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const savingRef = useRef(false)

  useEffect(() => {
    if (mode === 'create') {
      setLoadState({ status: 'ready' })
      setForm(emptyForm())
      setIsClosed(false)
      return
    }

    if (!jobId || !Number.isSafeInteger(jobId) || jobId <= 0) {
      setLoadState({ status: 'not-found' })
      return
    }

    const controller = new AbortController()
    let active = true
    setLoadState({ status: 'loading' })
    setIsClosed(false)

    getJobById(jobId, controller.signal)
      .then((job) => {
        if (active && !controller.signal.aborted) {
          setForm(formFromJob(job))
          setFieldErrors({})
          setIsClosed(job.status === 'CLOSED')
          setLoadState({ status: 'ready' })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          const apiError = toApiError(error)
          if (apiError.status === 404) {
            setLoadState({ status: 'not-found' })
          } else if (apiError.status === 403) {
            setLoadState({ status: 'forbidden' })
          } else {
            setLoadState({
              status: 'error',
              message:
                apiError.status === 0
                  ? 'Cannot reach the server. Please try again.'
                  : apiError.message,
            })
          }
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [jobId, mode, retryCount])

  const isReadOnly = mode === 'edit' && loadState.status === 'ready' && isClosed
  const today = getTodayLocalDate()

  function updateField<Key extends keyof JobFormValues>(
    key: Key,
    value: JobFormValues[Key],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
    setFieldErrors((current) => ({ ...current, [key]: undefined }))
    setFormError('')
    setCompanyMissing(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (savingRef.current || loadState.status !== 'ready' || isReadOnly) {
      return
    }

    const validation = validateJobForm(form)
    setFieldErrors(validation.errors)
    setFormError('')
    setCompanyMissing(false)

    if (!validation.request) {
      return
    }

    savingRef.current = true
    setIsSaving(true)

    try {
      if (mode === 'create') {
        await createJob(validation.request)
        showToast('Job posted', 'success')
      } else {
        if (!jobId) {
          setLoadState({ status: 'not-found' })
          return
        }

        await updateJob(jobId, validation.request)
        showToast('Job updated', 'success')
      }

      navigate('/recruiter/jobs')
    } catch (error: unknown) {
      const apiError = toApiError(error)

      if (
        mode === 'create' &&
        apiError.status === 404 &&
        apiError.message.toLowerCase().includes('company not found')
      ) {
        setCompanyMissing(true)
      } else if (mode === 'edit' && apiError.status === 403) {
        setLoadState({ status: 'forbidden' })
      } else if (mode === 'edit' && apiError.status === 404) {
        setLoadState({ status: 'not-found' })
      } else if (apiError.status === 400) {
        const errors = getJobFieldErrors(apiError)
        setFieldErrors(errors)
        if (Object.keys(errors).length === 0) {
          setFormError(apiError.message)
        }
      } else if (apiError.status === 0) {
        setFormError('Cannot reach the server. Please try again.')
      } else {
        setFormError(apiError.message)
      }
    } finally {
      savingRef.current = false
      setIsSaving(false)
    }
  }

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
          <Link
            to="/recruiter/jobs"
            className="inline-flex items-center gap-2 text-sm font-semibold text-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Back to my jobs
          </Link>
        </div>

        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
            Recruiter dashboard
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
            {mode === 'create' ? 'Post a job' : 'Edit job'}
          </h1>
        </div>

        {loadState.status === 'loading' ? (
          <div className="space-y-4">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : loadState.status === 'not-found' ? (
          <EmptyState
            icon={<BriefcaseBusiness aria-hidden="true" size={20} />}
            title="Job not found"
            text="This job may have been removed or the link may be incorrect."
            action={
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/recruiter/jobs')}
              >
                Back to my jobs
              </Button>
            }
          />
        ) : loadState.status === 'forbidden' ? (
          <EmptyState
            icon={<BriefcaseBusiness aria-hidden="true" size={20} />}
            title="You can't edit this job"
            text="Only the recruiter who posted this job can edit it."
            action={
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate('/recruiter/jobs')}
              >
                Back to my jobs
              </Button>
            }
          />
        ) : loadState.status === 'error' ? (
          <div className="max-w-2xl space-y-4">
            <ErrorMessage
              title="Could not load job"
              message={loadState.message}
            />
            <Button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Retry
            </Button>
          </div>
        ) : (
          <>
            {isReadOnly && (
              <div
                role="status"
                className="mb-6 rounded-control border border-warning/20 bg-warning-soft p-4 text-sm font-medium text-warning"
              >
                Closed jobs can&apos;t be edited.
              </div>
            )}

            {companyMissing && (
              <div className="mb-6 rounded-control border border-warning/20 bg-warning-soft p-4 text-warning">
                <p className="text-sm font-semibold">
                  Create your company profile before posting a job
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  className="mt-4"
                  onClick={() => navigate('/recruiter/company')}
                >
                  Create company profile
                </Button>
              </div>
            )}

            {formError && (
              <div className="mb-6">
                <ErrorMessage title="Could not save job" message={formError} />
              </div>
            )}

            <form className="space-y-6" noValidate onSubmit={handleSubmit}>
              <fieldset
                disabled={isReadOnly || isSaving}
                className="space-y-6"
              >
                <Card className="space-y-6">
                  <h2 className="text-lg font-bold text-text">
                    Job details
                  </h2>

                  <div>
                    <Input
                      id="job-title"
                      label="Title"
                      maxLength={MAX_TITLE_LENGTH}
                      placeholder="Job title"
                      value={form.title}
                      error={fieldErrors.title}
                      onChange={(event) =>
                        updateField('title', event.target.value)
                      }
                    />
                    <p className="mt-2 text-right text-xs text-muted">
                      {form.title.length}/{MAX_TITLE_LENGTH}
                    </p>
                  </div>

                  <div>
                    <Textarea
                      id="job-description"
                      label="Description"
                      rows={12}
                      maxLength={MAX_DESCRIPTION_LENGTH}
                      placeholder="Describe the role and responsibilities"
                      value={form.description}
                      error={fieldErrors.description}
                      onChange={(event) =>
                        updateField('description', event.target.value)
                      }
                    />
                    <p className="mt-2 text-right text-xs text-muted">
                      {form.description.length}/{MAX_DESCRIPTION_LENGTH}
                    </p>
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    <Input
                      id="job-location"
                      label="Location"
                      maxLength={MAX_LOCATION_LENGTH}
                      placeholder="City, country or Remote"
                      value={form.location}
                      error={fieldErrors.location}
                      onChange={(event) =>
                        updateField('location', event.target.value)
                      }
                    />
                    <Select
                      id="job-type"
                      label="Job type"
                      placeholder="Choose a job type"
                      options={jobTypeOptions}
                      value={form.jobType}
                      error={fieldErrors.jobType}
                      onChange={(event) => {
                        const value = event.target.value
                        updateField('jobType', isJobType(value) ? value : '')
                      }}
                    />
                  </div>

                  <div className="grid gap-5 md:grid-cols-3">
                    <Input
                      id="job-salary-min"
                      label="Minimum salary"
                      type="number"
                      min={0}
                      step="any"
                      placeholder="Optional"
                      value={form.salaryMin}
                      error={fieldErrors.salaryMin}
                      onChange={(event) =>
                        updateField('salaryMin', event.target.value)
                      }
                    />
                    <Input
                      id="job-salary-max"
                      label="Maximum salary"
                      type="number"
                      min={0}
                      step="any"
                      placeholder="Optional"
                      value={form.salaryMax}
                      error={fieldErrors.salaryMax}
                      onChange={(event) =>
                        updateField('salaryMax', event.target.value)
                      }
                    />
                    <Input
                      id="job-experience"
                      label="Experience required (years)"
                      type="number"
                      min={0}
                      step={1}
                      placeholder="Required"
                      value={form.experienceRequired}
                      error={fieldErrors.experienceRequired}
                      onChange={(event) =>
                        updateField(
                          'experienceRequired',
                          event.target.value,
                        )
                      }
                    />
                  </div>

                  <SkillsInput
                    id="job-skills"
                    label="Required skills"
                    value={form.skillsRequired}
                    error={fieldErrors.skillsRequired}
                    placeholder="Type a skill, then Enter"
                    maxLength={MAX_SKILLS_LENGTH}
                    disabled={isReadOnly || isSaving}
                    onChange={(skills) =>
                      updateField('skillsRequired', skills)
                    }
                  />

                  <div className="max-w-sm">
                    <Input
                      id="job-deadline"
                      label="Application deadline"
                      type="date"
                      min={today}
                      value={form.deadline}
                      error={fieldErrors.deadline}
                      onChange={(event) =>
                        updateField('deadline', event.target.value)
                      }
                    />
                  </div>
                </Card>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    loading={isSaving}
                    disabled={isReadOnly}
                  >
                    {mode === 'create' ? 'Post job' : 'Save changes'}
                  </Button>
                </div>
              </fieldset>
            </form>
          </>
        )}
      </div>
    </PageContainer>
  )
}
