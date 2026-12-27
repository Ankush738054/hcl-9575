// Shows a company logo image with colorful square initials fallback matching RozgarHub references.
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
  sm: 'size-10 rounded-[11px] text-xs',
  md: 'size-12 rounded-[14px] text-sm',
  lg: 'size-14 rounded-[16px] text-base',
}

function getInitials(companyName: string): string {
  const words = companyName.trim().split(/\s+/).filter(Boolean)

  if (words.length === 0) {
    return 'RH'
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
        className={`shrink-0 border border-border bg-surface object-cover ${sizeClasses[size]} ${className}`}
        onError={() => setFailedUrl(resolvedUrl)}
      />
    )
  }

  return (
    <span
      role="img"
      aria-label={`${companyName || 'Company'} logo`}
      className={`inline-grid shrink-0 place-items-center font-extrabold tracking-tight ${avatarColors[getColorIndex(companyName)]} ${sizeClasses[size]} ${className}`}
    >
      {getInitials(companyName)}
    </span>
  )
}
