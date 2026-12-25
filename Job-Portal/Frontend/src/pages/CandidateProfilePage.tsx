// Loads and edits the authenticated candidate's profile fields, photo, cover image, and resumes.
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Trash2, Upload } from 'lucide-react'
import { getMyProfile, saveMyProfile } from '../api/candidateProfile'
import { toApiError } from '../api/client'
import { deleteImage, uploadImage, validateImageFile } from '../api/images'
import { PageContainer } from '../components/layout/PageContainer'
import { MyResumesSection } from '../components/profile/MyResumesSection'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Input } from '../components/ui/Input'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { SkillsInput } from '../components/ui/SkillsInput'
import { Textarea } from '../components/ui/Textarea'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import { useProtectedImage } from '../hooks/useProtectedImage'
import type { ApiError } from '../types/api'
import type { CandidateProfileRequest } from '../types/candidateProfile'
import { splitSkills } from '../utils/splitSkills'

const MAX_HEADLINE_LENGTH = 255
const MAX_SKILLS_LENGTH = 1000
const MAX_EDUCATION_LENGTH = 1000
const MAX_ABOUT_LENGTH = 2000
const MAX_LOCATION_LENGTH = 255
const MAX_URL_LENGTH = 255

type ProfileForm = {
  phone: string
  headline: string
  skills: string[]
  experienceYears: number | ''
  education: string
  about: string
  location: string
  linkedinUrl: string
  githubUrl: string
  portfolioUrl: string
}

type ProfileErrors = Partial<Record<keyof CandidateProfileRequest, string>>

function emptyProfileForm(): ProfileForm {
  return {
    phone: '',
    headline: '',
    skills: [],
    experienceYears: '',
    education: '',
    about: '',
    location: '',
    linkedinUrl: '',
    githubUrl: '',
    portfolioUrl: '',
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
    about: profile.about ?? '',
    location: profile.location ?? '',
    linkedinUrl: profile.linkedinUrl ?? '',
    githubUrl: profile.githubUrl ?? '',
    portfolioUrl: profile.portfolioUrl ?? '',
  }
}

function validateOptionalUrl(value: string, label: string): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) {
    return undefined
  }
  if (trimmed.length > MAX_URL_LENGTH) {
    return `${label} should not exceed ${MAX_URL_LENGTH} characters`
  }
  if (!/^https?:\/\/\S+$/i.test(trimmed)) {
    return `${label} must start with http:// or https://`
  }
  return undefined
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
  if (form.about.length > MAX_ABOUT_LENGTH) {
    errors.about = 'About should not exceed 2000 characters'
  }
  if (form.location.length > MAX_LOCATION_LENGTH) {
    errors.location = 'Location should not exceed 255 characters'
  }

  const linkedinError = validateOptionalUrl(form.linkedinUrl, 'LinkedIn URL')
  if (linkedinError) {
    errors.linkedinUrl = linkedinError
  }
  const githubError = validateOptionalUrl(form.githubUrl, 'GitHub URL')
  if (githubError) {
    errors.githubUrl = githubError
  }
  const portfolioError = validateOptionalUrl(form.portfolioUrl, 'Portfolio URL')
  if (portfolioError) {
    errors.portfolioUrl = portfolioError
  }

  return errors
}

function optionalText(value: string): string | null {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function createRequest(form: ProfileForm): CandidateProfileRequest {
  const skills = form.skills.join(', ')

  return {
    phone: optionalText(form.phone),
    headline: form.headline.trim() ? form.headline : null,
    skills: optionalText(skills),
    experienceYears:
      form.experienceYears === '' ? null : form.experienceYears,
    education: form.education.trim() ? form.education : null,
    about: form.about.trim() ? form.about : null,
    location: optionalText(form.location),
    linkedinUrl: optionalText(form.linkedinUrl),
    githubUrl: optionalText(form.githubUrl),
    portfolioUrl: optionalText(form.portfolioUrl),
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
      case 'about':
        errors.about = fieldError.message
        break
      case 'location':
        errors.location = fieldError.message
        break
      case 'linkedinUrl':
        errors.linkedinUrl = fieldError.message
        break
      case 'githubUrl':
        errors.githubUrl = fieldError.message
        break
      case 'portfolioUrl':
        errors.portfolioUrl = fieldError.message
        break
    }
  }

  return errors
}

export default function CandidateProfilePage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const photoInputRef = useRef<HTMLInputElement | null>(null)
  const coverInputRef = useRef<HTMLInputElement | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState<ProfileForm>(emptyProfileForm)
  const [fieldErrors, setFieldErrors] = useState<ProfileErrors>({})
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [hasPhoto, setHasPhoto] = useState(false)
  const [hasCover, setHasCover] = useState(false)
  const [photoVersion, setPhotoVersion] = useState(0)
  const [coverVersion, setCoverVersion] = useState(0)
  const [imageError, setImageError] = useState('')
  const [uploadingImage, setUploadingImage] = useState<'photo' | 'cover' | null>(null)
  const savingRef = useRef(false)

  const photoObjectUrl = useProtectedImage(
    '/candidates/me/photo',
    hasPhoto,
    photoVersion,
  )
  const coverObjectUrl = useProtectedImage(
    '/candidates/me/cover',
    hasCover,
    coverVersion,
  )

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setIsLoading(true)
    setLoadError('')
    getMyProfile(controller.signal)
      .then((profile) => {
        if (active && !controller.signal.aborted) {
          setForm(formFromProfile(profile))
          setHasPhoto(profile?.hasPhoto ?? false)
          setHasCover(profile?.hasCover ?? false)
          setFieldErrors({})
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

  async function handleImageUpload(
    kind: 'photo' | 'cover',
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || uploadingImage !== null) {
      return
    }

    setImageError('')
    const validationError = validateImageFile(file)
    if (validationError) {
      setImageError(validationError)
      return
    }

    setUploadingImage(kind)
    try {
      await uploadImage(`/candidates/me/${kind}`, file)
      if (kind === 'photo') {
        setHasPhoto(true)
        setPhotoVersion((v) => v + 1)
        showToast('Photo updated', 'success')
      } else {
        setHasCover(true)
        setCoverVersion((v) => v + 1)
        showToast('Cover image updated', 'success')
      }
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setImageError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setUploadingImage(null)
    }
  }

  async function handleImageDelete(kind: 'photo' | 'cover') {
    if (uploadingImage !== null) {
      return
    }

    setImageError('')
    setUploadingImage(kind)
    try {
      await deleteImage(`/candidates/me/${kind}`)
      if (kind === 'photo') {
        setHasPhoto(false)
        setPhotoVersion((v) => v + 1)
        showToast('Photo removed', 'success')
      } else {
        setHasCover(false)
        setCoverVersion((v) => v + 1)
        showToast('Cover image removed', 'success')
      }
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setImageError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setUploadingImage(null)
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
      setHasPhoto(result.profile.hasPhoto)
      setHasCover(result.profile.hasCover)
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

        <Card className="mt-8 overflow-hidden p-0">
          <div className="relative h-36 bg-accent-soft sm:h-44">
            {coverObjectUrl && (
              <img
                src={coverObjectUrl}
                alt="Profile cover"
                className="h-full w-full object-cover"
              />
            )}
            <div className="absolute right-4 top-4 flex items-center gap-2">
              <input
                ref={coverInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                className="sr-only"
                disabled={uploadingImage !== null}
                onChange={(event) => void handleImageUpload('cover', event)}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                loading={uploadingImage === 'cover'}
                disabled={uploadingImage !== null}
                onClick={() => coverInputRef.current?.click()}
              >
                <Upload aria-hidden="true" size={14} />
                {hasCover ? 'Change cover' : 'Add cover'}
              </Button>
              {hasCover && (
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  disabled={uploadingImage !== null}
                  onClick={() => void handleImageDelete('cover')}
                >
                  <Trash2 aria-hidden="true" size={14} />
                  Remove
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-4">
              {photoObjectUrl ? (
                <img
                  src={photoObjectUrl}
                  alt={`${fullName} photo`}
                  className="size-16 shrink-0 rounded-pill border border-border object-cover"
                />
              ) : (
                <span
                  aria-label={`${fullName} initials`}
                  className="inline-grid size-16 shrink-0 place-items-center rounded-pill border border-border bg-accent-soft text-lg font-bold text-accent-text"
                  role="img"
                >
                  {getInitials(fullName)}
                </span>
              )}
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-text">
                  {fullName}
                </h2>
                <p className="mt-1 truncate text-sm text-muted">{email}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={photoInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                className="sr-only"
                disabled={uploadingImage !== null}
                onChange={(event) => void handleImageUpload('photo', event)}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                loading={uploadingImage === 'photo'}
                disabled={uploadingImage !== null}
                onClick={() => photoInputRef.current?.click()}
              >
                <Upload aria-hidden="true" size={14} />
                {hasPhoto ? 'Change photo' : 'Upload photo'}
              </Button>
              {hasPhoto && (
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  disabled={uploadingImage !== null}
                  onClick={() => void handleImageDelete('photo')}
                >
                  <Trash2 aria-hidden="true" size={14} />
                  Remove
                </Button>
              )}
            </div>
          </div>
          {imageError && (
            <div className="px-6 pb-6">
              <ErrorMessage title="Image update failed" message={imageError} />
            </div>
          )}
        </Card>

        {isLoading ? (
          <div className="mt-8 space-y-4">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : loadError ? (
          <div className="mt-8 max-w-2xl space-y-4">
            <ErrorMessage title="Could not load profile" message={loadError} />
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
              <ErrorMessage title="Could not save profile" message={formError} />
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
                  <Input
                    id="candidate-location"
                    label="Location"
                    maxLength={MAX_LOCATION_LENGTH}
                    placeholder="City, country"
                    value={form.location}
                    error={fieldErrors.location}
                    onChange={(event) => {
                      setForm((current) => ({
                        ...current,
                        location: event.target.value,
                      }))
                      setFieldErrors((current) => ({
                        ...current,
                        location: undefined,
                      }))
                      setFormError('')
                    }}
                  />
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
                        experienceYears: value === '' ? '' : Number(value),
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

                <div className="md:col-span-2">
                  <SkillsInput
                    id="candidate-skills"
                    value={form.skills}
                    error={fieldErrors.skills}
                    placeholder="Type a skill, then Enter"
                    maxLength={MAX_SKILLS_LENGTH}
                    onChange={(skills) => {
                      setForm((current) => ({ ...current, skills }))
                      setFieldErrors((current) => ({
                        ...current,
                        skills: undefined,
                      }))
                      setFormError('')
                    }}
                  />
                </div>
              </div>

              <div>
                <Textarea
                  id="candidate-about"
                  label="About"
                  maxLength={MAX_ABOUT_LENGTH}
                  placeholder="Write a short summary about yourself"
                  value={form.about}
                  error={fieldErrors.about}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      about: event.target.value,
                    }))
                    setFieldErrors((current) => ({
                      ...current,
                      about: undefined,
                    }))
                    setFormError('')
                  }}
                />
                <p className="mt-2 text-right text-xs text-muted">
                  {form.about.length}/{MAX_ABOUT_LENGTH}
                </p>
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

              <div className="grid gap-5 md:grid-cols-3">
                <Input
                  id="candidate-linkedin"
                  label="LinkedIn URL"
                  type="url"
                  maxLength={MAX_URL_LENGTH}
                  placeholder="https://linkedin.com/in/..."
                  value={form.linkedinUrl}
                  error={fieldErrors.linkedinUrl}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      linkedinUrl: event.target.value,
                    }))
                    setFieldErrors((current) => ({
                      ...current,
                      linkedinUrl: undefined,
                    }))
                    setFormError('')
                  }}
                />
                <Input
                  id="candidate-github"
                  label="GitHub URL"
                  type="url"
                  maxLength={MAX_URL_LENGTH}
                  placeholder="https://github.com/..."
                  value={form.githubUrl}
                  error={fieldErrors.githubUrl}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      githubUrl: event.target.value,
                    }))
                    setFieldErrors((current) => ({
                      ...current,
                      githubUrl: undefined,
                    }))
                    setFormError('')
                  }}
                />
                <Input
                  id="candidate-portfolio"
                  label="Portfolio URL"
                  type="url"
                  maxLength={MAX_URL_LENGTH}
                  placeholder="https://your-site.com"
                  value={form.portfolioUrl}
                  error={fieldErrors.portfolioUrl}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      portfolioUrl: event.target.value,
                    }))
                    setFieldErrors((current) => ({
                      ...current,
                      portfolioUrl: undefined,
                    }))
                    setFormError('')
                  }}
                />
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" loading={isSaving}>
                Save profile
              </Button>
            </div>
          </form>
        )}

        <MyResumesSection />
      </div>
    </PageContainer>
  )
}
