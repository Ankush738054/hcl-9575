// Renders a small accessible loading indicator.
import { LoaderCircle } from 'lucide-react'

export type SpinnerProps = {
  size?: 'sm' | 'md' | 'lg'
  label?: string
  className?: string
}

const sizeClasses: Record<NonNullable<SpinnerProps['size']>, string> = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-6',
}

export function Spinner({
  size = 'md',
  label = 'Loading',
  className = '',
}: SpinnerProps) {
  return (
    <span className={`inline-flex ${className}`} role="status">
      <LoaderCircle
        aria-hidden="true"
        className={`animate-spin ${sizeClasses[size]} ${className || 'text-accent-text'}`}
        strokeWidth={1.75}
      />
      <span className="sr-only">{label}</span>
    </span>
  )
}
