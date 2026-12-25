// Fetches an authenticated image blob into an object URL and revokes it on cleanup.
import { useEffect, useState } from 'react'
import { fetchProtectedImage } from '../api/images'

export function useProtectedImage(
  url: string | null,
  enabled: boolean,
  version = 0,
): string | null {
  const [objectUrl, setObjectUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled || !url) {
      setObjectUrl(null)
      return
    }

    const controller = new AbortController()
    let active = true
    let createdUrl: string | null = null

    fetchProtectedImage(url, controller.signal)
      .then((nextUrl) => {
        if (active && !controller.signal.aborted) {
          createdUrl = nextUrl
          setObjectUrl(nextUrl)
        } else if (nextUrl) {
          URL.revokeObjectURL(nextUrl)
        }
      })
      .catch(() => {
        if (active && !controller.signal.aborted) {
          setObjectUrl(null)
        }
      })

    return () => {
      active = false
      controller.abort()
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl)
      }
    }
  }, [enabled, url, version])

  return objectUrl
}
