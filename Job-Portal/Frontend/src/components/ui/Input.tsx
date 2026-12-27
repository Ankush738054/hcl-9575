// Renders a labeled rounded input with accessible validation messaging.
import { useId, type InputHTMLAttributes } from 'react'

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  error?: string
}

export function Input({
  label,
  error,
  id,
  className = '',
  'aria-describedby': ariaDescribedBy,
  ...props
}: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`

  return (
    <div className="w-full">
      {label && (
        <label
          className="mb-2 block text-sm font-semibold text-text"
          htmlFor={inputId}
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`h-12 w-full rounded-control border border-border bg-surface px-4 text-sm text-text placeholder:text-muted/80 transition-colors duration-150 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={ariaDescribedBy ?? (error ? errorId : undefined)}
        {...props}
      />
      {error && (
        <p id={errorId} className="mt-2 text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
