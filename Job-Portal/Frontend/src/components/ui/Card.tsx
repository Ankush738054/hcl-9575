// Provides a reusable white surface with a subtle one-pixel border.
import type { HTMLAttributes } from 'react'

export type CardProps = HTMLAttributes<HTMLDivElement>

export function Card({ className = '', ...props }: CardProps) {
  return (
    <div
      className={`min-w-0 rounded-card border border-border bg-surface p-6 transition-[background-color,border-color,color] duration-150 hover:border-accent hover:shadow-soft ${className}`}
      {...props}
    />
  )
}
