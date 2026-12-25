// Shows a company logo image with deterministic initials fallback on missing or failed loads.
import { useEffect, useState } from 'react'
import { resolveApiUrl } from '../../utils/resolveApiUrl'

export type CompanyAvatarProps = {
  companyName: string
  logoUrl?: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const avatarColors = [
  'bg-avatar-accent text-avatar-accent-text',
  'bg-avatar-slate text-avatar-slate-text',
  'bg-avatar-stone text-avatar-stone-text',
  'bg-avatar-zinc text-avatar-zinc-text',
  'bg-avatar-neutral text-avatar-neutral-text',
  'bg-avatar-gray text-avatar-gray-text',
]

const sizeClasses: Record<NonNullable<CompanyAvatarProps['size']>, string> = {
  sm: 'size-10 text-xs',
  md: 'size-12 text-sm',
  lg: 'size-14 text-base',
}

function getInitials(companyName: string): string {
  const words = companyName.trim().split(/\s+/).filter(Boolean)

  if (words.length === 0) {
    return 'JP'
  }

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase()
  }

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
}

function getColorIndex(companyName: string): number {
  let hash = 0

  for (const character of companyName.toLowerCase()) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  }

  return hash % avatarColors.length
}

export function CompanyAvatar({
  companyName,
  logoUrl,
  size = 'md',
  className = '',
}: CompanyAvatarProps) {
  const resolvedUrl = resolveApiUrl(logoUrl)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  useEffect(() => {
    setFailedUrl(null)
  }, [resolvedUrl])

  if (resolvedUrl && failedUrl !== resolvedUrl) {
    return (
      <img
        src={resolvedUrl}
        alt={`${companyName || 'Company'} logo`}
        className={`shrink-0 rounded-control border border-border bg-surface object-cover ${sizeClasses[size]} ${className}`}
        onError={() => setFailedUrl(resolvedUrl)}
      />
    )
  }

  return (
    <span
      role="img"
      aria-label={`${companyName || 'Company'} logo`}
      className={`inline-grid shrink-0 place-items-center rounded-control font-bold ${avatarColors[getColorIndex(companyName)]} ${sizeClasses[size]} ${className}`}
    >
      {getInitials(companyName)}
    </span>
  )
}
