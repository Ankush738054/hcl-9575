// Loads and edits the authenticated candidate's backend profile.
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { getMyProfile, saveMyProfile } from '../api/candidateProfile'
import { toApiError } from '../api/client'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Input } from '../components/ui/Input'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { SkillPill } from '../components/ui/SkillPill'
import { Textarea } from '../components/ui/Textarea'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import type { CandidateProfileRequest } from '../types/candidateProfile'
import type { ApiError } from '../types/api'
import { splitSkills } from '../utils/splitSkills'

const MAX_HEADLINE_LENGTH = 255
const MAX_SKILLS_LENGTH = 1000
const MAX_EDUCATION_LENGTH = 1000

type ProfileForm = {
  phone: string
  headline: string
  skills: string[]
  experienceYears: number | ''
  education: string
}

type ProfileErrors = Partial<
  Record<keyof CandidateProfileRequest, string>
>

function emptyProfileForm(): ProfileForm {
  return {
    phone: '',
    headline: '',
    skills: [],
    experienceYears: '',
    education: '',
  }
}

function getInitials(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean)

  if (words.length === 0) {
    return 'U'
  }

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
}

function formFromProfile(
  profile: Awaited<ReturnType<typeof getMyProfile>>,
): ProfileForm {
  if (!profile) {
    return emptyProfileForm()
  }

  return {
    phone: profile.phone ?? '',
    headline: profile.headline ?? '',
    skills: splitSkills(profile.skills),
    experienceYears: profile.experienceYears ?? '',
    education: profile.education ?? '',
  }
}

function validateProfile(form: ProfileForm): ProfileErrors {
  const errors: ProfileErrors = {}
  const phone = form.phone.trim()
  const skills = form.skills.join(', ')

  if (phone && !/^\d{10}$/.test(phone)) {
    errors.phone = 'Phone must be exactly 10 digits'
  }
  if (form.headline.length > MAX_HEADLINE_LENGTH) {
    errors.headline = 'Headline should not exceed 255 character'
  }
  if (skills.length > MAX_SKILLS_LENGTH) {
    errors.skills = 'Skills should not exceed 1000 character'
  }
  if (
    form.experienceYears !== '' &&
    (!Number.isInteger(form.experienceYears) ||
      form.experienceYears < 0 ||
      form.experienceYears > 60)
  ) {
    errors.experienceYears =
      'Experience must be a whole number between 0 and 60'
  }
  if (form.education.length > MAX_EDUCATION_LENGTH) {
    errors.education = 'Education should not be greater than 1000 character'
  }

  return errors
}

function createRequest(form: ProfileForm): CandidateProfileRequest {
  const skills = form.skills.join(', ')

  return {
    phone: form.phone.trim() ? form.phone.trim() : null,
    headline: form.headline.trim() ? form.headline : null,
    skills: skills.trim() ? skills : null,
    experienceYears:
      form.experienceYears === '' ? null : form.experienceYears,
    education: form.education.trim() ? form.education : null,
  }
}

function getProfileFieldErrors(error: ApiError): ProfileErrors {
  const errors: ProfileErrors = {}

  for (const fieldError of error.fieldErrors ?? []) {
    switch (fieldError.field) {
      case 'phone':
        errors.phone = fieldError.message
        break
      case 'headline':
        errors.headline = fieldError.message
        break
      case 'skills':
        errors.skills = fieldError.message
        break
      case 'experienceYears':
        errors.experienceYears = fieldError.message
        break
      case 'education':
        errors.education = fieldError.message
        break
    }
  }

  return errors
}

export default function CandidateProfilePage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [retryCount, setRetryCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState<ProfileForm>(emptyProfileForm)
  const [skillsInput, setSkillsInput] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ProfileErrors>({})
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const savingRef = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setIsLoading(true)
    setLoadError('')
    getMyProfile(controller.signal)
      .then((profile) => {
        if (active && !controller.signal.aborted) {
          setForm(formFromProfile(profile))
          setFieldErrors({})
          setSkillsInput('')
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          const apiError = toApiError(error)
          setLoadError(
            apiError.status === 0
              ? 'Cannot reach the server. Please try again.'
              : apiError.message,
          )
        }
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [retryCount])

  function addSkill(value: string) {
    const skill = value.trim()
    setSkillsInput('')

    if (!skill) {
      return
    }

    if (form.skills.some((existing) => existing.toLowerCase() === skill.toLowerCase())) {
      setFieldErrors((current) => ({ ...current, skills: undefined }))
      setFormError('')
      return
    }

    const nextSkills = [...form.skills, skill]
    if (nextSkills.join(', ').length > MAX_SKILLS_LENGTH) {
      setFieldErrors((current) => ({
        ...current,
        skills: 'Skills should not exceed 1000 character',
      }))
      setSkillsInput(value)
      return
    }

    setForm((current) => ({ ...current, skills: nextSkills }))
    setFieldErrors((current) => ({ ...current, skills: undefined }))
    setFormError('')
  }

  function removeSkill(skillToRemove: string) {
    setForm((current) => ({
      ...current,
      skills: current.skills.filter(
        (skill) => skill.toLowerCase() !== skillToRemove.toLowerCase(),
      ),
    }))
    setFieldErrors((current) => ({ ...current, skills: undefined }))
    setFormError('')
  }

  function handleSkillsKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addSkill(skillsInput)
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (savingRef.current) {
      return
    }

    const errors = validateProfile(form)
    setFieldErrors(errors)
    setFormError('')

    if (Object.keys(errors).length > 0) {
      return
    }

    savingRef.current = true
    setIsSaving(true)

    try {
      const result = await saveMyProfile(createRequest(form))
      setForm(formFromProfile(result.profile))
      setSkillsInput('')
      setFieldErrors({})
      showToast(
        result.created ? 'Profile created' : 'Profile updated',
        'success',
      )
    } catch (error: unknown) {
      const apiError = toApiError(error)

      if (apiError.status === 400) {
        const errorsFromServer = getProfileFieldErrors(apiError)
        setFieldErrors(errorsFromServer)

        if (Object.keys(errorsFromServer).length === 0) {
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

  const skillsValue = form.skills.join(', ')
  const fullName = user?.fullName ?? 'Candidate'
  const email = user?.email ?? ''

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
            Candidate dashboard
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
            My profile
          </h1>
        </div>

        <Card className="mt-8 flex items-center gap-4">
          <span
            aria-label={`${fullName} initials`}
            className="inline-grid size-14 shrink-0 place-items-center rounded-pill border border-border bg-accent-soft text-lg font-bold text-accent-text"
            role="img"
          >
            {getInitials(fullName)}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-text">{fullName}</h2>
            <p className="mt-1 truncate text-sm text-muted">{email}</p>
          </div>
        </Card>

        {isLoading ? (
          <div className="mt-8 space-y-4">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : loadError ? (
          <div className="mt-8 max-w-2xl space-y-4">
            <ErrorMessage
              title="Could not load profile"
              message={loadError}
            />
            <Button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Retry
            </Button>
          </div>
        ) : (
          <form className="mt-8 space-y-6" noValidate onSubmit={handleSave}>
            {formError && (
              <ErrorMessage
                title="Could not save profile"
                message={formError}
              />
            )}

            <Card className="space-y-6">
              <h2 className="text-lg font-bold text-text">
                Professional details
              </h2>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <Input
                    id="candidate-phone"
                    label="Phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    placeholder="10-digit phone number"
                    value={form.phone}
                    error={fieldErrors.phone}
                    onChange={(event) => {
                      setForm((current) => ({
                        ...current,
                        phone: event.target.value,
                      }))
                      setFieldErrors((current) => ({
                        ...current,
                        phone: undefined,
                      }))
                      setFormError('')
                    }}
                  />
                  <p className="mt-2 text-xs text-muted">
                    Enter exactly 10 digits.
                  </p>
                </div>

                <div>
                  <Input
                    id="candidate-headline"
                    label="Headline"
                    maxLength={MAX_HEADLINE_LENGTH}
                    placeholder="A short professional headline"
                    value={form.headline}
                    error={fieldErrors.headline}
                    onChange={(event) => {
                      setForm((current) => ({
                        ...current,
                        headline: event.target.value,
                      }))
                      setFieldErrors((current) => ({
                        ...current,
                        headline: undefined,
                      }))
                      setFormError('')
                    }}
                  />
                  <p className="mt-2 text-right text-xs text-muted">
                    {form.headline.length}/{MAX_HEADLINE_LENGTH}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="candidate-skills"
                    className="mb-2 block text-sm font-medium text-text"
                  >
                    Skills
                  </label>
                  <div
                    className={`flex min-h-12 flex-wrap items-center gap-2 rounded-control border bg-surface px-3 py-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 ${
                      fieldErrors.skills ? 'border-danger' : 'border-border'
                    }`}
                  >
                    {form.skills.map((skill) => (
                      <span
                        key={skill.toLowerCase()}
                        className="inline-flex items-center gap-1"
                      >
                        <SkillPill>{skill}</SkillPill>
                        <button
                          type="button"
                          aria-label={`Remove ${skill}`}
                          className="inline-grid size-7 place-items-center rounded-pill text-muted hover:bg-page hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
                          onClick={() => removeSkill(skill)}
                        >
                          <X aria-hidden="true" size={14} />
                        </button>
                      </span>
                    ))}
                    <input
                      id="candidate-skills"
                      type="text"
                      maxLength={MAX_SKILLS_LENGTH}
                      value={skillsInput}
                      aria-invalid={fieldErrors.skills ? true : undefined}
                      aria-describedby={
                        fieldErrors.skills ? 'candidate-skills-error' : undefined
                      }
                      className="h-9 min-w-32 flex-1 bg-transparent px-2 text-sm text-text outline-none placeholder:text-muted"
                      placeholder="Type a skill, then Enter"
                      onChange={(event) => {
                        setSkillsInput(event.target.value)
                        setFieldErrors((current) => ({
                          ...current,
                          skills: undefined,
                        }))
                        setFormError('')
                      }}
                      onKeyDown={handleSkillsKeyDown}
                      onBlur={() => addSkill(skillsInput)}
                    />
                  </div>
                  {fieldErrors.skills && (
                    <p
                      id="candidate-skills-error"
                      className="mt-2 text-sm text-danger"
                    >
                      {fieldErrors.skills}
                    </p>
                  )}
                  <p className="mt-2 text-right text-xs text-muted">
                    {skillsValue.length}/{MAX_SKILLS_LENGTH}
                  </p>
                </div>

                <div>
                  <Input
                    id="candidate-experience"
                    label="Experience (years)"
                    type="number"
                    min={0}
                    max={60}
                    step={1}
                    placeholder="0"
                    value={form.experienceYears}
                    error={fieldErrors.experienceYears}
                    onChange={(event) => {
                      const value = event.target.value
                      setForm((current) => ({
                        ...current,
                        experienceYears:
                          value === '' ? '' : Number(value),
                      }))
                      setFieldErrors((current) => ({
                        ...current,
                        experienceYears: undefined,
                      }))
                      setFormError('')
                    }}
                  />
                  <p className="mt-2 text-xs text-muted">
                    Whole number from 0 to 60.
                  </p>
                </div>
              </div>

              <div>
                <Textarea
                  id="candidate-education"
                  label="Education"
                  maxLength={MAX_EDUCATION_LENGTH}
                  placeholder="Add your education details"
                  value={form.education}
                  error={fieldErrors.education}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      education: event.target.value,
                    }))
                    setFieldErrors((current) => ({
                      ...current,
                      education: undefined,
                    }))
                    setFormError('')
                  }}
                />
                <p className="mt-2 text-right text-xs text-muted">
                  {form.education.length}/{MAX_EDUCATION_LENGTH}
                </p>
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" loading={isSaving}>
                Save profile
              </Button>
            </div>
          </form>
        )}
      </div>
    </PageContainer>
  )
}
