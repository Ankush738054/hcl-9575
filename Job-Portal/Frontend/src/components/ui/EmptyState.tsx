// Shows a consistent empty result state with an optional action.
import type { ReactNode } from 'react'

export type EmptyStateProps = {
  icon: ReactNode
  title: string
  text: string
  action?: ReactNode
}

export function EmptyState({ icon, title, text, action }: EmptyStateProps) {
  return (
    <div className="flex items-start gap-4 py-4">
      <span className="inline-flex rounded-control border border-border p-4 text-muted">
        {icon}
      </span>
      <div>
        <h2 className="font-medium text-text">{title}</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">{text}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  )
}
