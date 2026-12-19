// Presents an accessible inline error message.
import { CircleAlert } from 'lucide-react'

export type ErrorMessageProps = {
  message: string
  title?: string
}

export function ErrorMessage({
  message,
  title = 'Something went wrong',
}: ErrorMessageProps) {
  return (
    <div
      className="flex items-start gap-4 rounded-control border border-danger/20 bg-danger-soft p-4 text-danger"
      role="alert"
    >
      <CircleAlert aria-hidden="true" className="mt-2 shrink-0" size={20} />
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-2 text-sm">{message}</p>
      </div>
    </div>
  )
}
