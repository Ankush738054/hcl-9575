// Provides a reusable rounded surface card matching the RozgarHub bento aesthetic.
import type { HTMLAttributes } from 'react'

export type CardProps = HTMLAttributes<HTMLDivElement>

export function Card({ className = '', ...props }: CardProps) {
  return (
    <div
      className={`min-w-0 rounded-card border border-border bg-surface p-6 transition-[background-color,border-color,box-shadow] duration-150 hover:shadow-soft ${className}`}
      {...props}
    />
  )
}
