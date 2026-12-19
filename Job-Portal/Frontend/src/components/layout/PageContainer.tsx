// Constrains page content to 1120 pixels and adds responsive side padding.
import type { HTMLAttributes } from 'react'

export type PageContainerProps = HTMLAttributes<HTMLDivElement>

export function PageContainer({
  className = '',
  ...props
}: PageContainerProps) {
  return (
    <div
      className={`mx-auto w-full max-w-[1120px] px-6 ${className}`}
      {...props}
    />
  )
}
