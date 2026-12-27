// Implements account registration with role selection and live password rules.
import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, BriefcaseBusiness, UserRound } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AuthShell } from '../components/auth/AuthShell'
import { Button } from '../components/ui/Button'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Input } from '../components/ui/Input'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import type { ApiError } from '../types/api'
import type { RegisterRequest } from '../types/auth'
import { getHomePathForRole } from '../utils/auth'
import {
  getRegistrationPasswordRules,
  validateEmail,
  validateFullName,
} from '../utils/validators'

type RegisterFields = {
  fullName?: string
  email?: string
  password?: string
  confirmPassword?: string
}

type RegistrationRole = RegisterRequest['role']

function isApiError(error: unknown): error is ApiError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof error.status === 'number' &&
    'message' in error &&
    typeof error.message === 'string'
  )
}

function focusFirstError(errors: RegisterFields) {
  const fieldIds = [
    ['fullName', 'register-full-name'],
    ['email', 'register-email'],
    ['password', 'register-password'],
    ['confirmPassword', 'register-confirm-password'],
  ] as const
  const firstError = fieldIds.find(([field]) => errors[field])

  if (firstError) {
    window.requestAnimationFrame(() => {
      document.getElementById(firstError[1])?.focus()
    })
  }
}

export default function RegisterPage() {
  const { isAuthenticated, role, register } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [accountRole, setAccountRole] = useState<RegistrationRole>('CANDIDATE')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<RegisterFields>({})
  const [touched, setTouched] = useState({
    fullName: false,
    email: false,
    password: false,
    confirmPassword: false,
  })
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const passwordRules = getRegistrationPasswordRules(password)

  if (isAuthenticated && role) {
    return <Navigate to={getHomePathForRole(role)} replace />
  }

  function validateFields(): RegisterFields {
    const errors: RegisterFields = {
      fullName: validateFullName(fullName),
      email: validateEmail(email),
    }

    if (!passwordRules.required) {
      errors.password = 'Password is required.'
    } else if (!passwordRules.minimumLength || !passwordRules.maximumLength) {
      errors.password = 'Password must be 8-64 characters.'
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.'
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.'
    }

    return errors
  }

  function handleBlur(field: keyof RegisterFields) {
    setTouched((current) => ({ ...current, [field]: true }))
    const errors = validateFields()
    setFieldErrors((current) => ({ ...current, [field]: errors[field] }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    setSubmitted(true)
    setFormError('')
    const errors = validateFields()
    setFieldErrors(errors)

    if (
      errors.fullName ||
      errors.email ||
      errors.password ||
      errors.confirmPassword
    ) {
      focusFirstError(errors)
      return
    }

    setIsSubmitting(true)

    const request: RegisterRequest = {
      role: accountRole,
      fullName: fullName.trim(),
      email: email.trim(),
      password,
    }

    try {
      await register(request)
      showToast('Account created. Please verify your email.')
      navigate('/verify-email', {
        replace: true,
        state: { email: request.email },
      })
    } catch (error: unknown) {
      if (isApiError(error)) {
        if (error.status === 409) {
          const duplicateError = { email: error.message || 'Email is already registered.' }
          setFieldErrors(duplicateError)
          focusFirstError(duplicateError)
        } else if (error.status === 400 && error.fieldErrors) {
          const errorsFromServer: RegisterFields = {}

          for (const fieldError of error.fieldErrors) {
            if (
              fieldError.field === 'fullName' ||
              fieldError.field === 'email' ||
              fieldError.field === 'password'
            ) {
              errorsFromServer[fieldError.field] = fieldError.message
            }
          }

          setFieldErrors(errorsFromServer)
          focusFirstError(errorsFromServer)
          if (Object.keys(errorsFromServer).length === 0) {
            setFormError(error.message)
          }
        } else if (error.status === 0 || error.status >= 500) {
          setFormError('Cannot reach the server. Please try again.')
        } else {
          setFormError(error.message || 'Unable to create your account.')
        }
      } else {
        setFormError('Unable to create your account. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const passwordRuleItems = [
    { key: 'required', label: 'Password is required', passed: passwordRules.required },
    { key: 'minimumLength', label: 'At least 8 characters', passed: passwordRules.minimumLength },
    { key: 'maximumLength', label: 'No more than 64 characters', passed: passwordRules.maximumLength },
  ]

  return (
    <AuthShell
      badge="Create account"
      heading="Start your next chapter today."
      subheading="Join RozgarHub as a candidate looking for your next role or a recruiter hiring great talent."
    >
      <div className="py-2 sm:p-4">
        <h2 className="text-3xl font-extrabold tracking-tight text-text sm:text-4xl">
          Join RozgarHub
        </h2>
        <p className="mt-2 text-sm text-muted">
          Choose how you want to get started.
        </p>

        {formError && (
          <div className="mt-6">
            <ErrorMessage message={formError} title="Registration failed" />
          </div>
        )}

        <form className="mt-7 space-y-5" noValidate onSubmit={handleSubmit}>
          <fieldset>
            <legend className="mb-3 text-sm font-medium text-text">
              I am a
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={accountRole === 'CANDIDATE'}
                className={`flex min-h-24 cursor-pointer flex-col items-start justify-center gap-2 rounded-[16px] border p-4 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  accountRole === 'CANDIDATE'
                    ? 'border-accent bg-accent text-accent-fg shadow-soft'
                    : 'border-border bg-surface text-text hover:border-text/35'
                }`}
                onClick={() => setAccountRole('CANDIDATE')}
              >
                <UserRound aria-hidden="true" size={20} />
                <span className="text-sm font-bold">I&apos;m looking for a job</span>
              </button>
              <button
                type="button"
                aria-pressed={accountRole === 'RECRUITER'}
                className={`flex min-h-24 cursor-pointer flex-col items-start justify-center gap-2 rounded-[16px] border p-4 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  accountRole === 'RECRUITER'
                    ? 'border-lavender-ink/30 bg-lavender text-lavender-ink shadow-soft'
                    : 'border-border bg-surface text-text hover:border-text/35'
                }`}
                onClick={() => setAccountRole('RECRUITER')}
              >
                <BriefcaseBusiness aria-hidden="true" size={20} />
                <span className="text-sm font-bold">I&apos;m hiring</span>
              </button>
            </div>
          </fieldset>

          <Input
            id="register-full-name"
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            value={fullName}
            error={fieldErrors.fullName}
            onChange={(event) => {
              setFullName(event.target.value)
              setFormError('')
              if (submitted || touched.fullName) {
                setFieldErrors((current) => ({
                  ...current,
                  fullName: validateFullName(event.target.value),
                }))
              }
            }}
            onBlur={() => handleBlur('fullName')}
          />

          <Input
            id="register-email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={fieldErrors.email}
            onChange={(event) => {
              setEmail(event.target.value)
              setFormError('')
              if (submitted || touched.email) {
                setFieldErrors((current) => ({
                  ...current,
                  email: validateEmail(event.target.value),
                }))
              }
            }}
            onBlur={() => handleBlur('email')}
          />

          <div className="relative">
            <Input
              id="register-password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Create a password"
              value={password}
              error={fieldErrors.password}
              aria-describedby={
                submitted && fieldErrors.password
                  ? 'register-password-error register-password-rules'
                  : 'register-password-rules'
              }
              className="pr-12"
              onChange={(event) => {
                setPassword(event.target.value)
                setFormError('')
                if (submitted || touched.password) {
                  const rules = getRegistrationPasswordRules(event.target.value)
                  setFieldErrors((current) => ({
                    ...current,
                    password: !rules.required
                      ? 'Password is required.'
                      : !rules.minimumLength || !rules.maximumLength
                        ? 'Password must be 8-64 characters.'
                        : undefined,
                    confirmPassword:
                      confirmPassword && event.target.value !== confirmPassword
                        ? 'Passwords do not match.'
                        : undefined,
                  }))
                }
              }}
              onBlur={() => handleBlur('password')}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute right-3 top-9 inline-grid size-10 place-items-center rounded-control text-muted hover:bg-page hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
              onClick={() => setShowPassword((visible) => !visible)}
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" size={18} />
              ) : (
                <Eye aria-hidden="true" size={18} />
              )}
            </button>
            <ul
              id="register-password-rules"
              className="mt-3 space-y-1 text-xs text-muted"
              aria-label="Password requirements"
            >
              {passwordRuleItems.map(({ key, label, passed }) => (
                <li
                  key={key}
                  className={passed ? 'text-success' : 'text-muted'}
                >
                  <span aria-hidden="true" className="mr-2">
                    {passed ? '✓' : '○'}
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative">
            <Input
              id="register-confirm-password"
              label="Confirm password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              error={fieldErrors.confirmPassword}
              className="pr-12"
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                setFormError('')
                if (submitted || touched.confirmPassword) {
                  setFieldErrors((current) => ({
                    ...current,
                    confirmPassword: !event.target.value
                      ? 'Please confirm your password.'
                      : event.target.value !== password
                        ? 'Passwords do not match.'
                        : undefined,
                  }))
                }
              }}
              onBlur={() => handleBlur('confirmPassword')}
            />
            <button
              type="button"
              aria-label={
                showConfirmPassword
                  ? 'Hide confirm password'
                  : 'Show confirm password'
              }
              aria-pressed={showConfirmPassword}
              className="absolute right-3 top-9 inline-grid size-10 place-items-center rounded-control text-muted hover:bg-page hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
              onClick={() => setShowConfirmPassword((visible) => !visible)}
            >
              {showConfirmPassword ? (
                <EyeOff aria-hidden="true" size={18} />
              ) : (
                <Eye aria-hidden="true" size={18} />
              )}
            </button>
          </div>

          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Create account →
          </Button>
        </form>

        <p className="mt-7 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-bold text-text underline decoration-accent decoration-2 underline-offset-4 hover:text-accent-text"
          >
            Log in
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
