// Implements password reset with token validation, password rules, and confirm password.
import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { resetPassword } from '../api/auth'
import { AuthShell } from '../components/auth/AuthShell'
import { Button } from '../components/ui/Button'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Input } from '../components/ui/Input'
import { useToast } from '../components/ui/Toast'
import type { ApiError } from '../types/api'
import { getRegistrationPasswordRules } from '../utils/validators'

type ResetFields = {
  newPassword?: string
  confirmPassword?: string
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

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const token = searchParams.get('token')?.trim() ?? ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<ResetFields>({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const passwordRules = getRegistrationPasswordRules(newPassword)

  function validateFields(): ResetFields {
    const errors: ResetFields = {}

    if (!passwordRules.required) {
      errors.newPassword = 'Password is required.'
    } else if (!passwordRules.minimumLength || !passwordRules.maximumLength) {
      errors.newPassword = 'Password must be 8-64 characters.'
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.'
    } else if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }

    return errors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting || !token) {
      return
    }

    setFormError('')
    const errors = validateFields()
    setFieldErrors(errors)

    if (errors.newPassword || errors.confirmPassword) {
      return
    }

    setIsSubmitting(true)

    try {
      await resetPassword({ token, newPassword })
      showToast('Password has been reset. Please log in.')
      navigate('/login', { replace: true })
    } catch (error: unknown) {
      if (isApiError(error)) {
        if (error.status === 0 || error.status >= 500) {
          setFormError('Cannot reach the server. Please try again.')
        } else {
          setFormError(error.message || 'Unable to reset password.')
        }
      } else {
        setFormError('Unable to reset password. Please try again.')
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
    <AuthShell>
      <div className="rounded-card border border-border bg-surface p-8 shadow-soft sm:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
          Account recovery
        </p>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-text">
          Reset your password
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Choose a new password for your account.
        </p>

        {!token ? (
          <div className="mt-6 space-y-6">
            <ErrorMessage
              title="Invalid reset link"
              message="This password reset link is missing a token. Please request a new reset link."
            />
            <Link
              to="/forgot-password"
              className="block text-center text-sm font-semibold text-accent-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
            >
              Request a new reset link
            </Link>
          </div>
        ) : (
          <>
            {formError && (
              <div className="mt-6">
                <ErrorMessage message={formError} title="Reset failed" />
              </div>
            )}

            <form className="mt-8 space-y-5" noValidate onSubmit={handleSubmit}>
              <div className="relative">
                <Input
                  id="reset-new-password"
                  label="New password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a new password"
                  value={newPassword}
                  error={fieldErrors.newPassword}
                  aria-describedby="reset-password-rules"
                  className="pr-12"
                  onChange={(event) => {
                    setNewPassword(event.target.value)
                    setFormError('')
                    setFieldErrors((current) => ({
                      ...current,
                      newPassword: undefined,
                    }))
                  }}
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
                  id="reset-password-rules"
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
                  id="reset-confirm-password"
                  label="Confirm password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  error={fieldErrors.confirmPassword}
                  className="pr-12"
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    setFormError('')
                    setFieldErrors((current) => ({
                      ...current,
                      confirmPassword: undefined,
                    }))
                  }}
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

              <Button type="submit" className="w-full" loading={isSubmitting}>
                Reset password
              </Button>
            </form>
          </>
        )}

        <p className="mt-8 text-center text-sm text-muted">
          Back to{' '}
          <Link
            to="/login"
            className="font-semibold text-accent-text underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Login
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
