// Loads and edits the recruiter's personal profile, photo, company details, logo, and cover.
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Trash2, Upload } from 'lucide-react'
import { getMyCompany, saveMyCompany } from '../api/company'
import { toApiError } from '../api/client'
import { deleteImage, uploadImage, validateImageFile } from '../api/images'
import {
  getMyRecruiterProfile,
  updateMyRecruiterProfile,
} from '../api/recruiterProfile'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { CompanyAvatar } from '../components/ui/CompanyAvatar'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Input } from '../components/ui/Input'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { Textarea } from '../components/ui/Textarea'
import { useToast } from '../components/ui/Toast'
import { useProtectedImage } from '../hooks/useProtectedImage'
import type { ApiError } from '../types/api'
import type { CompanyRequest, CompanyResponse } from '../types/company'
import { resolveApiUrl } from '../utils/resolveApiUrl'

const MAX_NAME_LENGTH = 150
const MAX_DESCRIPTION_LENGTH = 2000
const MAX_WEBSITE_LENGTH = 1000
const MAX_LOCATION_LENGTH = 150
const MAX_DESIGNATION_LENGTH = 100

type CompanyForm = CompanyRequest
type CompanyFieldErrors = Partial<Record<keyof CompanyRequest, string>>

function emptyCompanyForm(): CompanyForm {
  return {
    name: '',
    description: null,
    website: null,
    location: null,
  }
}

function formFromCompany(company: CompanyResponse | null): CompanyForm {
  if (!company) {
    return emptyCompanyForm()
  }

  return {
    name: company.name,
    description: company.description,
    website: company.website,
    location: company.location,
  }
}

function getFieldErrors(error: ApiError): CompanyFieldErrors {
  const errors: CompanyFieldErrors = {}

  for (const fieldError of error.fieldErrors ?? []) {
    switch (fieldError.field) {
      case 'name':
        errors.name = fieldError.message
        break
      case 'description':
        errors.description = fieldError.message
        break
      case 'website':
        errors.website = fieldError.message
        break
      case 'location':
        errors.location = fieldError.message
        break
    }
  }

  return errors
}

function optionalText(value: string | null): string | null {
  return value?.trim() ? value : null
}

function getInitials(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    return 'R'
  }
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
}

export default function RecruiterCompanyPage() {
  const { showToast } = useToast()
  const recruiterPhotoInputRef = useRef<HTMLInputElement | null>(null)
  const logoInputRef = useRef<HTMLInputElement | null>(null)
  const coverInputRef = useRef<HTMLInputElement | null>(null)

  const [retryCount, setRetryCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [recruiterName, setRecruiterName] = useState('Recruiter')
  const [recruiterEmail, setRecruiterEmail] = useState('')
  const [designation, setDesignation] = useState('')
  const [designationError, setDesignationError] = useState('')
  const [savingDesignation, setSavingDesignation] = useState(false)
  const [hasRecruiterPhoto, setHasRecruiterPhoto] = useState(false)
  const [recruiterPhotoVersion, setRecruiterPhotoVersion] = useState(0)
  const [recruiterImageError, setRecruiterImageError] = useState('')
  const [uploadingRecruiterPhoto, setUploadingRecruiterPhoto] = useState(false)

  const [companyId, setCompanyId] = useState<number | null>(null)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const [logoVersion, setLogoVersion] = useState(0)
  const [coverVersion, setCoverVersion] = useState(0)
  const [companyImageError, setCompanyImageError] = useState('')
  const [uploadingCompanyImage, setUploadingCompanyImage] = useState<
    'logo' | 'cover' | null
  >(null)

  const [form, setForm] = useState<CompanyForm>(emptyCompanyForm)
  const [fieldErrors, setFieldErrors] = useState<CompanyFieldErrors>({})
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const savingRef = useRef(false)

  const recruiterPhotoObjectUrl = useProtectedImage(
    '/recruiters/me/photo',
    hasRecruiterPhoto,
    recruiterPhotoVersion,
  )

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setIsLoading(true)
    setLoadError('')
    Promise.all([
      getMyRecruiterProfile(controller.signal),
      getMyCompany(controller.signal),
    ])
      .then(([profile, company]) => {
        if (active && !controller.signal.aborted) {
          setRecruiterName(profile.fullName)
          setRecruiterEmail(profile.email)
          setDesignation(profile.designation ?? '')
          setHasRecruiterPhoto(profile.hasPhoto)

          setCompanyId(company?.id ?? null)
          setLogoUrl(company?.logoUrl ?? null)
          setCoverUrl(company?.coverUrl ?? null)
          setForm(formFromCompany(company))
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

  function updateField<Key extends keyof CompanyForm>(
    key: Key,
    value: CompanyForm[Key],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
    setFieldErrors((current) => ({ ...current, [key]: undefined }))
    setFormError('')
  }

  async function handleSaveDesignation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingDesignation) {
      return
    }
    if (designation.length > MAX_DESIGNATION_LENGTH) {
      setDesignationError('Designation must not exceed 100 characters')
      return
    }

    setSavingDesignation(true)
    setDesignationError('')
    try {
      const updated = await updateMyRecruiterProfile({
        designation: designation.trim() ? designation.trim() : null,
      })
      setDesignation(updated.designation ?? '')
      setHasRecruiterPhoto(updated.hasPhoto)
      showToast('Recruiter profile updated', 'success')
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setDesignationError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setSavingDesignation(false)
    }
  }

  async function handleRecruiterPhotoUpload(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || uploadingRecruiterPhoto) {
      return
    }
    setRecruiterImageError('')
    const validationError = validateImageFile(file)
    if (validationError) {
      setRecruiterImageError(validationError)
      return
    }

    setUploadingRecruiterPhoto(true)
    try {
      await uploadImage('/recruiters/me/photo', file)
      setHasRecruiterPhoto(true)
      setRecruiterPhotoVersion((v) => v + 1)
      showToast('Photo updated', 'success')
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setRecruiterImageError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setUploadingRecruiterPhoto(false)
    }
  }

  async function handleRecruiterPhotoDelete() {
    if (uploadingRecruiterPhoto) {
      return
    }
    setRecruiterImageError('')
    setUploadingRecruiterPhoto(true)
    try {
      await deleteImage('/recruiters/me/photo')
      setHasRecruiterPhoto(false)
      setRecruiterPhotoVersion((v) => v + 1)
      showToast('Photo removed', 'success')
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setRecruiterImageError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setUploadingRecruiterPhoto(false)
    }
  }

  async function handleCompanyImageUpload(
    kind: 'logo' | 'cover',
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || uploadingCompanyImage !== null || companyId === null) {
      return
    }
    setCompanyImageError('')
    const validationError = validateImageFile(file)
    if (validationError) {
      setCompanyImageError(validationError)
      return
    }

    setUploadingCompanyImage(kind)
    try {
      await uploadImage(`/recruiters/me/company/${kind}`, file)
      if (kind === 'logo') {
        setLogoUrl(`/api/v1/companies/${companyId}/logo`)
        setLogoVersion((v) => v + 1)
        showToast('Company logo updated', 'success')
      } else {
        setCoverUrl(`/api/v1/companies/${companyId}/cover`)
        setCoverVersion((v) => v + 1)
        showToast('Company cover updated', 'success')
      }
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setCompanyImageError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setUploadingCompanyImage(null)
    }
  }

  async function handleCompanyImageDelete(kind: 'logo' | 'cover') {
    if (uploadingCompanyImage !== null || companyId === null) {
      return
    }
    setCompanyImageError('')
    setUploadingCompanyImage(kind)
    try {
      await deleteImage(`/recruiters/me/company/${kind}`)
      if (kind === 'logo') {
        setLogoUrl(null)
        setLogoVersion((v) => v + 1)
        showToast('Company logo removed', 'success')
      } else {
        setCoverUrl(null)
        setCoverVersion((v) => v + 1)
        showToast('Company cover removed', 'success')
      }
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setCompanyImageError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setUploadingCompanyImage(null)
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (savingRef.current) {
      return
    }

    const errors: CompanyFieldErrors = {}
    if (!form.name.trim()) {
      errors.name = 'Name is required'
    } else if (form.name.length > MAX_NAME_LENGTH) {
      errors.name = 'Name must not be greater than 150 character'
    }
    if ((form.description?.length ?? 0) > MAX_DESCRIPTION_LENGTH) {
      errors.description = 'Description must not be greater than 2000 character'
    }
    if ((form.website?.length ?? 0) > MAX_WEBSITE_LENGTH) {
      errors.website = 'Website must not be greater than 1000 character'
    }
    if ((form.location?.length ?? 0) > MAX_LOCATION_LENGTH) {
      errors.location = 'Location must not be greater than 150 character'
    }

    setFieldErrors(errors)
    setFormError('')

    if (Object.keys(errors).length > 0) {
      return
    }

    savingRef.current = true
    setIsSaving(true)

    try {
      const result = await saveMyCompany({
        name: form.name.trim(),
        description: optionalText(form.description),
        website: optionalText(form.website),
        location: optionalText(form.location),
      })
      setCompanyId(result.company.id)
      setLogoUrl(result.company.logoUrl)
      setCoverUrl(result.company.coverUrl)
      setForm(formFromCompany(result.company))
      setFieldErrors({})
      showToast(
        result.created ? 'Company created' : 'Company updated',
        'success',
      )
    } catch (error: unknown) {
      const apiError = toApiError(error)

      if (apiError.status === 400) {
        const errorsFromServer = getFieldErrors(apiError)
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

  const description = form.description ?? ''
  const website = form.website ?? ''
  const location = form.location ?? ''
  const companyName = form.name.trim() || 'Company'
  const versionedLogoUrl = logoUrl ? `${logoUrl}?v=${logoVersion}` : null
  const resolvedCoverUrl = coverUrl
    ? resolveApiUrl(`${coverUrl}?v=${coverVersion}`)
    : null

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
            Recruiter dashboard
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
            Profile &amp; company
          </h1>
        </div>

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
          <div className="mt-8 space-y-8">
            <Card className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {recruiterPhotoObjectUrl ? (
                    <img
                      src={recruiterPhotoObjectUrl}
                      alt={`${recruiterName} photo`}
                      className="size-16 shrink-0 rounded-pill border border-border object-cover"
                    />
                  ) : (
                    <span
                      aria-label={`${recruiterName} initials`}
                      className="inline-grid size-16 shrink-0 place-items-center rounded-pill border border-border bg-accent-soft text-lg font-bold text-accent-text"
                      role="img"
                    >
                      {getInitials(recruiterName)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold text-text">
                      {recruiterName}
                    </h2>
                    <p className="mt-1 truncate text-sm text-muted">
                      {recruiterEmail}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={recruiterPhotoInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    className="sr-only"
                    disabled={uploadingRecruiterPhoto}
                    onChange={(event) => void handleRecruiterPhotoUpload(event)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={uploadingRecruiterPhoto}
                    disabled={uploadingRecruiterPhoto}
                    onClick={() => recruiterPhotoInputRef.current?.click()}
                  >
                    <Upload aria-hidden="true" size={14} />
                    {hasRecruiterPhoto ? 'Change photo' : 'Upload photo'}
                  </Button>
                  {hasRecruiterPhoto && (
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      disabled={uploadingRecruiterPhoto}
                      onClick={() => void handleRecruiterPhotoDelete()}
                    >
                      <Trash2 aria-hidden="true" size={14} />
                      Remove
                    </Button>
                  )}
                </div>
              </div>

              {recruiterImageError && (
                <ErrorMessage
                  title="Photo update failed"
                  message={recruiterImageError}
                />
              )}

              <form
                className="flex flex-col gap-3 sm:flex-row sm:items-end"
                onSubmit={handleSaveDesignation}
              >
                <div className="flex-1">
                  <Input
                    id="recruiter-designation"
                    label="Designation"
                    maxLength={MAX_DESIGNATION_LENGTH}
                    placeholder="e.g. Talent Acquisition Lead"
                    value={designation}
                    error={designationError || undefined}
                    onChange={(event) => {
                      setDesignation(event.target.value)
                      setDesignationError('')
                    }}
                  />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  className="shrink-0"
                  loading={savingDesignation}
                >
                  Save designation
                </Button>
              </form>
            </Card>

            <Card className="overflow-hidden p-0">
              <div className="relative h-36 bg-accent-soft sm:h-44">
                {resolvedCoverUrl && (
                  <img
                    src={resolvedCoverUrl}
                    alt={`${companyName} cover`}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute right-4 top-4 flex items-center gap-2">
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    className="sr-only"
                    disabled={
                      companyId === null || uploadingCompanyImage !== null
                    }
                    onChange={(event) =>
                      void handleCompanyImageUpload('cover', event)
                    }
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={uploadingCompanyImage === 'cover'}
                    disabled={
                      companyId === null || uploadingCompanyImage !== null
                    }
                    onClick={() => coverInputRef.current?.click()}
                  >
                    <Upload aria-hidden="true" size={14} />
                    {coverUrl ? 'Change cover' : 'Add cover'}
                  </Button>
                  {coverUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      disabled={uploadingCompanyImage !== null}
                      onClick={() => void handleCompanyImageDelete('cover')}
                    >
                      <Trash2 aria-hidden="true" size={14} />
                      Remove
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 p-6">
                <div className="flex items-center gap-4">
                  <CompanyAvatar
                    companyName={companyName}
                    logoUrl={versionedLogoUrl}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted">
                      Company preview
                    </p>
                    <h2 className="mt-1 truncate text-lg font-bold text-text">
                      {companyName}
                    </h2>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    className="sr-only"
                    disabled={
                      companyId === null || uploadingCompanyImage !== null
                    }
                    onChange={(event) =>
                      void handleCompanyImageUpload('logo', event)
                    }
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={uploadingCompanyImage === 'logo'}
                    disabled={
                      companyId === null || uploadingCompanyImage !== null
                    }
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <Upload aria-hidden="true" size={14} />
                    {logoUrl ? 'Change logo' : 'Upload logo'}
                  </Button>
                  {logoUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      disabled={uploadingCompanyImage !== null}
                      onClick={() => void handleCompanyImageDelete('logo')}
                    >
                      <Trash2 aria-hidden="true" size={14} />
                      Remove
                    </Button>
                  )}
                </div>
              </div>
              {companyId === null && (
                <p className="px-6 pb-4 text-xs text-muted">
                  Save your company details first to upload a logo or cover
                  image.
                </p>
              )}
              {companyImageError && (
                <div className="px-6 pb-6">
                  <ErrorMessage
                    title="Company image update failed"
                    message={companyImageError}
                  />
                </div>
              )}
            </Card>

            <form className="space-y-6" noValidate onSubmit={handleSave}>
              {formError && (
                <ErrorMessage
                  title="Could not save company profile"
                  message={formError}
                />
              )}

              <fieldset disabled={isSaving} className="space-y-6">
                <Card className="space-y-6">
                  <h2 className="text-lg font-bold text-text">
                    Company details
                  </h2>

                  <div>
                    <Input
                      id="company-name"
                      label="Company name"
                      maxLength={MAX_NAME_LENGTH}
                      placeholder="Your company name"
                      value={form.name}
                      error={fieldErrors.name}
                      onChange={(event) =>
                        updateField('name', event.target.value)
                      }
                    />
                    <p className="mt-2 text-right text-xs text-muted">
                      {form.name.length}/{MAX_NAME_LENGTH}
                    </p>
                  </div>

                  <div>
                    <Textarea
                      id="company-description"
                      label="Description"
                      maxLength={MAX_DESCRIPTION_LENGTH}
                      placeholder="Describe your company"
                      value={description}
                      error={fieldErrors.description}
                      onChange={(event) =>
                        updateField('description', event.target.value)
                      }
                    />
                    <p className="mt-2 text-right text-xs text-muted">
                      {description.length}/{MAX_DESCRIPTION_LENGTH}
                    </p>
                  </div>

                  <div className="grid gap-5 md:grid-cols-2">
                    <div>
                      <Input
                        id="company-website"
                        label="Website"
                        type="url"
                        maxLength={MAX_WEBSITE_LENGTH}
                        placeholder="https://example.com"
                        value={website}
                        error={fieldErrors.website}
                        onChange={(event) =>
                          updateField('website', event.target.value)
                        }
                      />
                      <p className="mt-2 text-right text-xs text-muted">
                        {website.length}/{MAX_WEBSITE_LENGTH}
                      </p>
                    </div>
                    <div>
                      <Input
                        id="company-location"
                        label="Location"
                        maxLength={MAX_LOCATION_LENGTH}
                        placeholder="City, country"
                        value={location}
                        error={fieldErrors.location}
                        onChange={(event) =>
                          updateField('location', event.target.value)
                        }
                      />
                      <p className="mt-2 text-right text-xs text-muted">
                        {location.length}/{MAX_LOCATION_LENGTH}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" loading={isSaving}>
                      Save company profile
                    </Button>
                  </div>
                </Card>
              </fieldset>
            </form>
          </div>
        )}
      </div>
    </PageContainer>
  )
}
