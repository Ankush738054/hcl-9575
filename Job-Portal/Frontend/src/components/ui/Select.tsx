// Renders a labeled native select with accessible validation messaging.
import { useId, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'

export type SelectOption = {
  value: string
  label: string
  disabled?: boolean
}

export type SelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'children'
> & {
  label?: string
  error?: string
  options: SelectOption[]
  placeholder?: string
}

export function Select({
  label,
  error,
  id,
  options,
  placeholder = 'Select an option',
  className = '',
  'aria-describedby': ariaDescribedBy,
  ...props
}: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const errorId = `${selectId}-error`

  return (
    <div className="w-full">
      {label && (
        <label
          className="mb-2 block text-sm font-medium text-text"
          htmlFor={selectId}
        >
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          className={`h-12 w-full appearance-none rounded-control border border-border bg-surface px-4 pr-12 text-sm text-text transition-colors duration-150 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:bg-page disabled:text-muted ${className}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={ariaDescribedBy ?? (error ? errorId : undefined)}
          {...props}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted"
          size={16}
        />
      </div>
      {error && (
        <p id={errorId} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
