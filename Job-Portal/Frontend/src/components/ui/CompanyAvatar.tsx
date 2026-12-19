// Shows deterministic initials and a soft, name-derived company color.
export type CompanyAvatarProps = {
  companyName: string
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
  size = 'md',
  className = '',
}: CompanyAvatarProps) {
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
