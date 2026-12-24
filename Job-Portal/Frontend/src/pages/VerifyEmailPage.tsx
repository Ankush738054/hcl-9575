// Implements email OTP verification with refresh-safe email input and 60s resend cooldown.
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { resendOtp, verifyEmail } from '../api/auth'
import { AuthShell } from '../components/auth/AuthShell'
import { Button } from '../components/ui/Button'
import { ErrorMessage } from '../components/ui/ErrorMessage'
import { Input } from '../components/ui/Input'
import { useToast } from '../components/ui/Toast'
import type { ApiError } from '../types/api'
import { validateEmail } from '../utils/validators'

const RESEND_COOLDOWN_SECONDS = 60

type VerifyFields = {
  email?: string
  otp?: string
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

function getInitialEmail(state: unknown): string {
  if (
    typeof state === 'object' &&
    state !== null &&
    'email' in state &&
    typeof state.email === 'string'
  ) {
    return state.email
  }
  return ''
}

function validateOtp(otp: string): string | undefined {
  const trimmed = otp.trim()
  if (!trimmed) {
    return 'Verification code is required.'
  }
  if (!/^\d{6}$/.test(trimmed)) {
    return 'Enter the 6-digit verification code.'
  }
  return undefined
}

export default function VerifyEmailPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [email, setEmail] = useState(() => getInitialEmail(location.state))
  const [otp, setOtp] = useState('')
  const [fieldErrors, setFieldErrors] = useState<VerifyFields>({})
  const [formError, setFormError] = useState('')
  const [infoMessage, setInfoMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [cooldown, setCooldown] = useState(() =>
    getInitialEmail(location.state) ? RESEND_COOLDOWN_SECONDS : 0,
  )

  useEffect(() => {
    if (cooldown <= 0) {
      return
    }
    const timer = window.setInterval(() => {
      setCooldown((current) => (current <= 1 ? 0 : current - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    setFormError('')
    setInfoMessage('')
    const errors: VerifyFields = {
      email: validateEmail(email),
      otp: validateOtp(otp),
    }
    setFieldErrors(errors)

    if (errors.email || errors.otp) {
      return
    }

    setIsSubmitting(true)

    try {
      await verifyEmail({ email: email.trim(), otp: otp.trim() })
      showToast('Email verified. Please log in.')
      navigate('/login', { replace: true })
    } catch (error: unknown) {
      if (isApiError(error)) {
        if (error.status === 0 || error.status >= 500) {
          setFormError('Cannot reach the server. Please try again.')
        } else {
          setFormError(error.message || 'Unable to verify email.')
        }
      } else {
        setFormError('Unable to verify email. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleResend() {
    if (isResending || cooldown > 0) {
      return
    }

    setFormError('')
    setInfoMessage('')
    const emailError = validateEmail(email)
    if (emailError) {
      setFieldErrors((current) => ({ ...current, email: emailError }))
      document.getElementById('verify-email')?.focus()
      return
    }

    setIsResending(true)

    try {
      const response = await resendOtp({ email: email.trim() })
      setInfoMessage(response.message)
      setCooldown(RESEND_COOLDOWN_SECONDS)
    } catch (error: unknown) {
      if (isApiError(error)) {
        if (error.status === 0 || error.status >= 500) {
          setFormError('Cannot reach the server. Please try again.')
        } else {
          setFormError(error.message || 'Unable to resend verification code.')
        }
      } else {
        setFormError('Unable to resend verification code. Please try again.')
      }
    } finally {
      setIsResending(false)
    }
  }

  return (
    <AuthShell>
      <div className="rounded-card border border-border bg-surface p-8 shadow-soft sm:p-10">
        <p className="text-sm font-bold uppercase tracking-[0.1em] text-accent-text">
          Email verification
        </p>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-text">
          Verify your email
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          Enter the 6-digit code sent to your email address. Codes expire in 10
          minutes.
        </p>

        {formError && (
          <div className="mt-6">
            <ErrorMessage message={formError} title="Verification failed" />
          </div>
        )}

        {infoMessage && (
          <p
            role="status"
            className="mt-6 rounded-control border border-border bg-page p-4 text-sm text-text"
          >
            {infoMessage}
          </p>
        )}

        <form className="mt-8 space-y-5" noValidate onSubmit={handleSubmit}>
          <Input
            id="verify-email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={fieldErrors.email}
            onChange={(event) => {
              setEmail(event.target.value)
              setFormError('')
              setFieldErrors((current) => ({ ...current, email: undefined }))
            }}
          />

          <Input
            id="verify-otp"
            label="Verification code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            maxLength={6}
            value={otp}
            error={fieldErrors.otp}
            onChange={(event) => {
              const digitsOnly = event.target.value.replace(/\D/g, '').slice(0, 6)
              setOtp(digitsOnly)
              setFormError('')
              setFieldErrors((current) => ({ ...current, otp: undefined }))
            }}
          />

          <Button type="submit" className="w-full" loading={isSubmitting}>
            Verify email
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={cooldown > 0}
            loading={isResending}
            onClick={handleResend}
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
          </Button>
        </div>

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
