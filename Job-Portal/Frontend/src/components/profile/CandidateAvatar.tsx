// Displays a candidate's protected photo fetched with the auth token or an initials fallback.
import { useProtectedImage } from '../../hooks/useProtectedImage'

type CandidateAvatarProps = {
  applicationId: number
  candidateName: string
  hasPhoto: boolean
}

function getInitials(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    return 'C'
  }
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
}

export function CandidateAvatar({
  applicationId,
  candidateName,
  hasPhoto,
}: CandidateAvatarProps) {
  const photoUrl = useProtectedImage(
    `/applications/${applicationId}/candidate-photo`,
    hasPhoto,
  )

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={`${candidateName} photo`}
        className="size-12 shrink-0 rounded-pill border border-border object-cover"
      />
    )
  }

  return (
    <span
      role="img"
      aria-label={`${candidateName} initials`}
      className="inline-grid size-12 shrink-0 place-items-center rounded-pill border border-border bg-accent-soft text-sm font-bold text-accent-text"
    >
      {getInitials(candidateName)}
    </span>
  )
}
