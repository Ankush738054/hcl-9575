// Implements the login form with client validation and API error handling.
import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { AuthShell } from '../components/auth/AuthShell'
import { Button } from '../components/ui/Button'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Input } from '../components/ui/Input'
import { useAuth } from '../context/AuthContext'
import type { ApiError } from '../types/api'
import { getHomePathForRole } from '../utils/auth'
import { validateEmail, validatePasswordRequired } from '../utils/validators'

type LoginFields = {
  email?: string
  password?: string
}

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

function getFieldErrors(error: ApiError): LoginFields {
  const fieldErrors: LoginFields = {}

  for (const fieldError of error.fieldErrors ?? []) {
    if (fieldError.field === 'email' || fieldError.field === 'password') {
      fieldErrors[fieldError.field] = fieldError.message
    }
  }

  return fieldErrors
}

function focusFirstError(errors: LoginFields) {
  const firstField = errors.email ? 'login-email' : errors.password
    ? 'login-password'
    : undefined

  if (firstField) {
    window.requestAnimationFrame(() => {
      document.getElementById(firstField)?.focus()
    })
  }
}

export default function LoginPage() {
  const { isAuthenticated, role, login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<LoginFields>({})
  const [touched, setTouched] = useState({ email: false, password: false })
  const [formError, setFormError] = useState('')
  const [showVerifyLink, setShowVerifyLink] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  if (isAuthenticated && role) {
    return <Navigate to={getHomePathForRole(role)} replace />
  }

  function validateFields(): LoginFields {
    return {
      email: validateEmail(email),
      password: validatePasswordRequired(password),
    }
  }

  function handleEmailBlur() {
    setTouched((current) => ({ ...current, email: true }))
    setFieldErrors((current) => ({ ...current, email: validateEmail(email) }))
  }

  function handlePasswordBlur() {
    setTouched((current) => ({ ...current, password: true }))
    setFieldErrors((current) => ({
      ...current,
      password: validatePasswordRequired(password),
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    setSubmitted(true)
    setFormError('')
    setShowVerifyLink(false)
    const errors = validateFields()
    setFieldErrors(errors)

    if (errors.email || errors.password) {
      focusFirstError(errors)
      return
    }

    setIsSubmitting(true)

    try {
      await login({ email: email.trim(), password })
    } catch (error: unknown) {
      if (isApiError(error)) {
        if (error.status === 401 || error.status === 403) {
          setFormError(error.message || 'Invalid email or password')
          if (
            error.status === 403 &&
            error.message.toLowerCase().includes('not verified')
          ) {
            setShowVerifyLink(true)
          }
        } else if (error.status === 400 && error.fieldErrors) {
          const errorsFromServer = getFieldErrors(error)
          setFieldErrors(errorsFromServer)
          focusFirstError(errorsFromServer)
          if (Object.keys(errorsFromServer).length === 0) {
            setFormError(error.message)
          }
        } else if (error.status === 0 || error.status >= 500) {
          setFormError('Cannot reach the server. Please try again.')
        } else {
          setFormError(error.message || 'Unable to log in. Please try again.')
        }
      } else {
        setFormError('Unable to log in. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell>
      <div className="rounded-card border border-border bg-surface p-8 shadow-soft sm:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
          Welcome back
        </p>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-text">
          Log in to your account
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Continue your job search or hiring journey.
        </p>

        {formError && (
          <div className="mt-6 space-y-2">
            <ErrorMessage message={formError} title="Login failed" />
            {showVerifyLink && (
              <p className="text-sm text-muted">
                <Link
                  to="/verify-email"
                  state={{ email: email.trim() }}
                  className="font-semibold text-accent-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  Verify your email
                </Link>
              </p>
            )}
          </div>
        )}

        <form className="mt-8 space-y-5" noValidate onSubmit={handleSubmit}>
          <Input
            id="login-email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={fieldErrors.email}
            onChange={(event) => {
              setEmail(event.target.value)
              setFormError('')
              setShowVerifyLink(false)
              if (submitted || touched.email) {
                setFieldErrors((current) => ({
                  ...current,
                  email: validateEmail(event.target.value),
                }))
              }
            }}
            onBlur={handleEmailBlur}
          />

          <div className="relative">
            <Input
              id="login-password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              error={fieldErrors.password}
              className="pr-12"
              onChange={(event) => {
                setPassword(event.target.value)
                setFormError('')
                setShowVerifyLink(false)
                if (submitted || touched.password) {
                  setFieldErrors((current) => ({
                    ...current,
                    password: validatePasswordRequired(event.target.value),
                  }))
                }
              }}
              onBlur={handlePasswordBlur}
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
          </div>

          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-sm font-medium text-accent-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" className="w-full" loading={isSubmitting}>
            Login
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-muted">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-accent-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Register
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
