// Provides a typed pill button with consistent variants, sizes, and loading state.
import type { ButtonHTMLAttributes } from 'react'
import { Spinner } from './Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent'
export type ButtonSize = 'sm' | 'md' | 'lg'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'border-transparent bg-ink text-page hover:opacity-90 active:opacity-80 dark:bg-accent dark:text-accent-fg dark:hover:bg-accent-hover disabled:opacity-50',
  accent:
    'border-transparent bg-accent text-accent-fg hover:bg-accent-hover active:opacity-90 disabled:opacity-50',
  secondary:
    'border-border bg-surface text-text hover:border-text/40 hover:bg-surface-muted/60 active:bg-surface-muted disabled:bg-surface-muted disabled:text-muted',
  ghost:
    'border-transparent bg-transparent text-muted hover:bg-surface-muted/70 hover:text-text active:bg-surface-muted',
  danger:
    'border-danger bg-danger text-on-danger hover:opacity-90 active:opacity-85 disabled:border-danger-soft disabled:bg-danger-soft disabled:text-danger',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-xs sm:text-sm',
  md: 'h-11 px-6 text-sm',
  lg: 'h-13 px-8 text-base',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-pill border font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner size="sm" label="Loading" className="text-current" />}
      {children}
    </button>
  )
}
