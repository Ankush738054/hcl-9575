// Provides a typed button with consistent variants, sizes, and loading state.
import type { ButtonHTMLAttributes } from 'react'
import { Spinner } from './Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'border-accent bg-accent text-accent-fg hover:border-accent-hover hover:bg-accent-hover hover:text-accent-fg active:bg-accent-hover active:text-accent-fg disabled:border-accent-soft disabled:bg-accent-soft disabled:text-accent-text',
  secondary:
    'border-border bg-surface text-text hover:bg-page active:bg-border disabled:bg-page disabled:text-muted',
  ghost:
    'border-transparent bg-transparent text-muted hover:bg-page hover:text-text active:bg-border',
  danger:
    'border-danger bg-danger text-on-danger hover:bg-danger/90 active:bg-danger/90 disabled:border-danger-soft disabled:bg-danger-soft disabled:text-danger',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-10 px-4 text-sm',
  md: 'h-12 px-6 text-sm',
  lg: 'h-14 px-8 text-base',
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
      className={`inline-flex items-center justify-center gap-2 rounded-control border font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner size="sm" label="Loading" className="text-current" />}
      {children}
    </button>
  )
}
