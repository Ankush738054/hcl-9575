// Converts backend creation timestamps into short relative posting labels.
export function timeAgo(dateString: string): string {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) {
    return 'Posted recently'
  }

  const ageInDays = Math.floor(
    Math.max(0, Date.now() - date.getTime()) / (24 * 60 * 60 * 1000),
  )

  if (ageInDays === 0) {
    return 'Posted today'
  }

  if (ageInDays < 7) {
    return `${ageInDays}d ago`
  }

  if (ageInDays < 30) {
    return `${Math.floor(ageInDays / 7)}w ago`
  }

  if (ageInDays < 365) {
    return `${Math.floor(ageInDays / 30)}mo ago`
  }

  return `${Math.floor(ageInDays / 365)}y ago`
}
