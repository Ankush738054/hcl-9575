// Manages candidate saved-job IDs with optimistic save/unsave toggling and error rollback.
import { useCallback, useEffect, useState } from 'react'
import { toApiError } from '../api/client'
import { getSavedJobIds, saveJob, unsaveJob } from '../api/savedJobs'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'

export function useSavedJobIds() {
  const { isAuthenticated, role } = useAuth()
  const { showToast } = useToast()
  const isCandidate = isAuthenticated && role === 'CANDIDATE'
  const [savedIds, setSavedIds] = useState<Set<number>>(() => new Set())
  const [pendingIds, setPendingIds] = useState<Set<number>>(() => new Set())

  useEffect(() => {
    if (!isCandidate) {
      setSavedIds(new Set())
      setPendingIds(new Set())
      return
    }

    const controller = new AbortController()
    let active = true

    getSavedJobIds(controller.signal)
      .then((ids) => {
        if (active && !controller.signal.aborted) {
          setSavedIds(new Set(ids))
        }
      })
      .catch(() => {
        // Keep empty set silently; explicit toggles still surface errors.
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [isCandidate])

  const toggleSave = useCallback(
    async (jobId: number): Promise<boolean> => {
      if (!isCandidate) {
        return false
      }

      let wasSaved = false
      let alreadyPending = false

      setPendingIds((prev) => {
        if (prev.has(jobId)) {
          alreadyPending = true
          return prev
        }
        const next = new Set(prev)
        next.add(jobId)
        return next
      })

      if (alreadyPending) {
        return false
      }

      setSavedIds((prev) => {
        wasSaved = prev.has(jobId)
        const next = new Set(prev)
        if (wasSaved) {
          next.delete(jobId)
        } else {
          next.add(jobId)
        }
        return next
      })

      try {
        if (wasSaved) {
          await unsaveJob(jobId)
        } else {
          await saveJob(jobId)
        }
        return true
      } catch (error: unknown) {
        const apiError = toApiError(error)
        setSavedIds((prev) => {
          const next = new Set(prev)
          if (wasSaved) {
            next.add(jobId)
          } else {
            next.delete(jobId)
          }
          return next
        })
        showToast(apiError.message, 'error')
        return false
      } finally {
        setPendingIds((prev) => {
          const next = new Set(prev)
          next.delete(jobId)
          return next
        })
      }
    },
    [isCandidate, showToast],
  )

  return { isCandidate, savedIds, pendingIds, toggleSave }
}
