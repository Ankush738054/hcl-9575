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
      className="flex items-start gap-3 rounded-[16px] border border-danger/25 bg-danger-soft p-4 text-danger"
      role="alert"
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
      <div>
        <p className="text-sm font-bold">{title}</p>
        <p className="mt-1 text-sm leading-5">{message}</p>
      </div>
    </div>
  )
}
