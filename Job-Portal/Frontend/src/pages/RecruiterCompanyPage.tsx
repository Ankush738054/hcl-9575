// Loads and edits the authenticated recruiter's company profile.
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { getMyCompany, saveMyCompany } from '../api/company'
import { toApiError } from '../api/client'
import { PageContainer } from '../components/layout/PageContainer'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { CompanyAvatar } from '../components/ui/CompanyAvatar'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Input } from '../components/ui/Input'
import { SkeletonCard } from '../components/ui/SkeletonCard'
import { Textarea } from '../components/ui/Textarea'
import { useToast } from '../components/ui/Toast'
import type { ApiError } from '../types/api'
import type { CompanyRequest, CompanyResponse } from '../types/company'

const MAX_NAME_LENGTH = 150
const MAX_DESCRIPTION_LENGTH = 2000
const MAX_WEBSITE_LENGTH = 1000
const MAX_LOCATION_LENGTH = 150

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

export default function RecruiterCompanyPage() {
  const { showToast } = useToast()
  const [retryCount, setRetryCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState<CompanyForm>(emptyCompanyForm)
  const [fieldErrors, setFieldErrors] = useState<CompanyFieldErrors>({})
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const savingRef = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setIsLoading(true)
    setLoadError('')
    getMyCompany(controller.signal)
      .then((company) => {
        if (active && !controller.signal.aborted) {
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

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
            Recruiter dashboard
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
            Company profile
          </h1>
        </div>

        <Card className="mt-8 flex items-center gap-4">
          <CompanyAvatar companyName={companyName} size="lg" />
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">
              Company preview
            </p>
            <h2 className="mt-1 truncate text-lg font-bold text-text">
              {companyName}
            </h2>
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
              title="Could not load company profile"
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
                    onChange={(event) => updateField('name', event.target.value)}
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
        )}
      </div>
    </PageContainer>
  )
}
