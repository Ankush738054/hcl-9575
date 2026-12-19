// Renders a labeled multiline field with accessible validation messaging.
import { useId, type TextareaHTMLAttributes } from 'react'

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string
  error?: string
}

export function Textarea({
  label,
  error,
  id,
  className = '',
  'aria-describedby': ariaDescribedBy,
  ...props
}: TextareaProps) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const errorId = `${textareaId}-error`

  return (
    <div className="w-full">
      {label && (
        <label
          className="mb-2 block text-sm font-medium text-text"
          htmlFor={textareaId}
        >
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={`min-h-32 w-full resize-y rounded-control border border-border bg-surface px-4 py-4 text-sm text-text placeholder:text-muted transition-colors duration-150 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:bg-page disabled:text-muted ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={ariaDescribedBy ?? (error ? errorId : undefined)}
        {...props}
      />
      {error && (
        <p id={errorId} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
