// Implements the forgot-password request form with generic confirmation feedback.
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { forgotPassword } from '../api/auth'
import { AuthShell } from '../components/auth/AuthShell'
import { Button } from '../components/ui/Button'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Input } from '../components/ui/Input'
import type { ApiError } from '../types/api'
import { validateEmail } from '../utils/validators'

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

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | undefined>()
  const [formError, setFormError] = useState('')
  const [infoMessage, setInfoMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    setFormError('')
    setInfoMessage('')
    const error = validateEmail(email)
    setEmailError(error)

    if (error) {
      document.getElementById('forgot-email')?.focus()
      return
    }

    setIsSubmitting(true)

    try {
      const response = await forgotPassword({ email: email.trim() })
      setInfoMessage(response.message)
    } catch (err: unknown) {
      if (isApiError(err)) {
        if (err.status === 0 || err.status >= 500) {
          setFormError('Cannot reach the server. Please try again.')
        } else {
          setFormError(err.message || 'Unable to process request.')
        }
      } else {
        setFormError('Unable to process request. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      badge="Account recovery"
      heading="Reset your password quickly."
      subheading="We will send a secure reset link to the email associated with your RozgarHub account."
    >
      <div className="py-2 sm:p-4">
        <h2 className="text-3xl font-extrabold tracking-tight text-text">
          Forgot your password?
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Enter your email address and we&apos;ll send you a link to reset your
          password.
        </p>

        {formError && (
          <div className="mt-6">
            <ErrorMessage message={formError} title="Request failed" />
          </div>
        )}

        {infoMessage && (
          <p
            role="status"
            className="mt-6 rounded-[14px] border border-border bg-surface p-4 text-sm font-medium text-text"
          >
            {infoMessage}
          </p>
        )}

        <form className="mt-8 space-y-5" noValidate onSubmit={handleSubmit}>
          <Input
            id="forgot-email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={emailError}
            onChange={(event) => {
              setEmail(event.target.value)
              setFormError('')
              setEmailError(undefined)
            }}
          />

          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            Send reset link →
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-muted">
          Remembered your password?{' '}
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
