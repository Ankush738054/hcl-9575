// Shows a consistent rounded empty result state with an optional action.
import type { ReactNode } from 'react'

export type EmptyStateProps = {
  icon: ReactNode
  title: string
  text: string
  action?: ReactNode
}

export function EmptyState({ icon, title, text, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-card border border-dashed border-border bg-surface/60 p-8 sm:flex-row sm:items-center">
      <span className="inline-grid size-12 shrink-0 place-items-center rounded-[14px] bg-lavender text-lavender-ink">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-extrabold tracking-tight text-text">{title}</h2>
        <p className="mt-1 max-w-xl text-sm leading-6 text-muted">{text}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  )
}
