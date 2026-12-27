// Panel for running AI applicant ranking, polling progress, previewing top-N actions, and confirming updates.
import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Sparkles, X } from 'lucide-react'
import { toApiError } from '../../api/client'
import {
  confirmJobRanking,
  getJobRanking,
  startJobRanking,
} from '../../api/recruiterApplicants'
import type {
  JobRankingResponse,
  RankingConfirmResponse,
} from '../../types/application'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { ErrorMessage } from '../ui/ErrorMessage'
import { Input } from '../ui/Input'
import { useToast } from '../ui/Toast'

const POLL_INTERVAL_MS = 3000

type JobRankingPanelProps = {
  jobId: number
  onClose: () => void
  onConfirmed: () => void
}

function toFriendlyError(error: unknown): { status: number; message: string } {
  const apiError = toApiError(error)
  if (apiError.status === 0) {
    return {
      status: 0,
      message: 'Cannot reach the server. Please check your connection and try again.',
    }
  }
  if (apiError.status === 409) {
    return {
      status: 409,
      message:
        apiError.message ||
        'The ranking results are outdated or already changing. Please rank again.',
    }
  }
  return {
    status: apiError.status,
    message: apiError.message || 'Something went wrong. Please try again.',
  }
}

export function JobRankingPanel({
  jobId,
  onClose,
  onConfirmed,
}: JobRankingPanelProps) {
  const { showToast } = useToast()
  const [ranking, setRanking] = useState<JobRankingResponse | null>(null)
  const [isLoadingInitial, setIsLoadingInitial] = useState(true)
  const [isStarting, setIsStarting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [needsRerank, setNeedsRerank] = useState(false)
  const [topNInput, setTopNInput] = useState('3')
  const [preview, setPreview] = useState<RankingConfirmResponse | null>(null)
  const [confirmResult, setConfirmResult] =
    useState<RankingConfirmResponse | null>(null)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [isConfirming, setIsConfirming] = useState(false)
  const pollTimerRef = useRef<number | null>(null)

  function clearPolling() {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current)
      pollTimerRef.current = null
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setIsLoadingInitial(true)
    setErrorMessage('')
    getJobRanking(jobId, controller.signal)
      .then((data) => {
        if (active && !controller.signal.aborted) {
          setRanking(data)
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setErrorMessage(toFriendlyError(error).message)
        }
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setIsLoadingInitial(false)
        }
      })

    return () => {
      active = false
      controller.abort()
      clearPolling()
    }
  }, [jobId])

  useEffect(() => {
    clearPolling()

    if (!ranking || ranking.state !== 'RUNNING') {
      return
    }

    const controller = new AbortController()
    let active = true

    pollTimerRef.current = window.setTimeout(() => {
      getJobRanking(jobId, controller.signal)
        .then((data) => {
          if (active && !controller.signal.aborted) {
            setRanking(data)
          }
        })
        .catch((error: unknown) => {
          if (active && !controller.signal.aborted) {
            setErrorMessage(toFriendlyError(error).message)
            setRanking((current) =>
              current ? { ...current, state: 'IDLE' } : null,
            )
          }
        })
    }, POLL_INTERVAL_MS)

    return () => {
      active = false
      controller.abort()
      clearPolling()
    }
  }, [jobId, ranking])

  async function handleStartRanking() {
    if (isStarting || isPreviewing || isConfirming) {
      return
    }

    setIsStarting(true)
    setErrorMessage('')
    setNeedsRerank(false)
    setPreview(null)
    setConfirmResult(null)

    try {
      const started = await startJobRanking(jobId)
      setRanking(started)
    } catch (error: unknown) {
      const friendly = toFriendlyError(error)
      if (friendly.status === 409) {
        setNeedsRerank(true)
        setErrorMessage(
          'A ranking run is already active for this job. Please wait for it to finish or refresh.',
        )
        // Fetch current status so progress stays visible
        try {
          const current = await getJobRanking(jobId)
          setRanking(current)
        } catch {
          // Keep the 409 message visible.
        }
      } else {
        setErrorMessage(friendly.message)
      }
    } finally {
      setIsStarting(false)
    }
  }

  const parsedTopN = Number.parseInt(topNInput, 10)
  const validTopN = Number.isInteger(parsedTopN) && parsedTopN >= 1
  const canConfirmPreview =
    preview !== null &&
    ranking?.state === 'COMPLETED' &&
    ranking.startedAt !== null &&
    preview.rankingStartedAt === ranking.startedAt &&
    preview.topN === parsedTopN

  async function handlePreview() {
    if (
      !ranking ||
      ranking.state !== 'COMPLETED' ||
      !ranking.startedAt ||
      !validTopN ||
      isPreviewing ||
      isConfirming
    ) {
      return
    }

    setIsPreviewing(true)
    setErrorMessage('')
    setNeedsRerank(false)
    setConfirmResult(null)

    try {
      const result = await confirmJobRanking(jobId, {
        topN: parsedTopN,
        rankingStartedAt: ranking.startedAt,
        dryRun: true,
      })
      setPreview(result)
    } catch (error: unknown) {
      const friendly = toFriendlyError(error)
      setPreview(null)
      if (friendly.status === 409) {
        setNeedsRerank(true)
        setErrorMessage(
          'This ranking run is no longer valid. Please rank again to preview changes.',
        )
      } else {
        setErrorMessage(friendly.message)
      }
    } finally {
      setIsPreviewing(false)
    }
  }

  async function handleConfirm() {
    if (!canConfirmPreview || !ranking?.startedAt || isConfirming) {
      return
    }

    setIsConfirming(true)
    setErrorMessage('')
    setNeedsRerank(false)

    try {
      const result = await confirmJobRanking(jobId, {
        topN: parsedTopN,
        rankingStartedAt: ranking.startedAt,
        dryRun: false,
      })
      setPreview(null)
      setConfirmResult(result)
      showToast('Ranking decisions applied', 'success')
      onConfirmed()
    } catch (error: unknown) {
      const friendly = toFriendlyError(error)
      setPreview(null)
      if (friendly.status === 409) {
        setNeedsRerank(true)
        setErrorMessage(
          'This ranking run is no longer valid. Please rank again before confirming.',
        )
      } else {
        setErrorMessage(friendly.message)
      }
    } finally {
      setIsConfirming(false)
    }
  }

  const isRunning = ranking?.state === 'RUNNING'
  const progressPercent =
    ranking && ranking.total > 0
      ? Math.min(100, Math.round((ranking.done / ranking.total) * 100))
      : 0

  return (
    <Card className="mb-8 space-y-5 hover:border-border hover:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-text">
            <Sparkles aria-hidden="true" className="text-accent-text" size={18} />
            AI Applicant Ranking
          </h2>
          <p className="mt-1 text-sm text-muted">
            Ranks consented, active applicants using Google Gemini. Application
            statuses only change after you preview and confirm.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            loading={isStarting}
            disabled={isStarting || isRunning || isPreviewing || isConfirming}
            onClick={() => void handleStartRanking()}
          >
            <Sparkles aria-hidden="true" size={15} />
            {ranking?.state === 'COMPLETED' ? 'Rank again' : 'Start ranking'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={isConfirming}
            onClick={() => {
              clearPolling()
              onClose()
            }}
          >
            <X aria-hidden="true" size={15} />
            Close
          </Button>
        </div>
      </div>

      {errorMessage && (
        <ErrorMessage
          title={needsRerank ? 'Please rank again' : 'Ranking error'}
          message={errorMessage}
        />
      )}

      {isLoadingInitial ? (
        <p className="text-sm text-muted">Loading ranking status…</p>
      ) : isRunning && ranking ? (
        <div className="space-y-3 rounded-control border border-border bg-page p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-text">Ranking in progress…</span>
            <span className="text-muted">
              {ranking.done} of {ranking.total}
              {ranking.failed > 0 ? ` (${ranking.failed} failed)` : ''}
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-border"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      ) : ranking?.state === 'COMPLETED' ? (
        <div className="space-y-6">
          <p className="text-sm text-muted">
            Completed: {ranking.done} of {ranking.total} processed
            {ranking.failed > 0 ? ` (${ranking.failed} failed)` : ''}.
          </p>

          {confirmResult && (
            <div className="rounded-control border border-border bg-page p-4 text-sm text-text">
              <p className="font-semibold">Status updates applied</p>
              <p className="mt-1 text-muted">
                Shortlisted: {confirmResult.shortlisted.length} · Rejected:{' '}
                {confirmResult.rejected.length} · Skipped:{' '}
                {confirmResult.skipped.length}
              </p>
            </div>
          )}

          {ranking.ranked.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-text">
                Ranked applicants ({ranking.ranked.length})
              </h3>
              <ul className="space-y-3">
                {ranking.ranked.map((item, index) => (
                  <li
                    key={item.applicationId}
                    className="space-y-3 rounded-control border border-border bg-page p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-bold text-text">
                          #{index + 1} {item.candidateName}
                        </p>
                        <p className="break-all text-xs text-muted">
                          {item.candidateEmail}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge status={item.status} />
                        <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-bold text-text border border-border">
                          Score: {item.score}/100
                        </span>
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                          Strengths
                        </p>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-text">
                          {item.strengths}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                          Missing skills
                        </p>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-text">
                          {item.missingSkills}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="space-y-4 rounded-control border border-border bg-page p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="w-full sm:max-w-[180px]">
                    <Input
                      id="ranking-top-n"
                      type="number"
                      min={1}
                      label="Shortlist top N"
                      value={topNInput}
                      disabled={isPreviewing || isConfirming}
                      onChange={(event) => {
                        setTopNInput(event.target.value)
                        setPreview(null)
                        setConfirmResult(null)
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={isPreviewing}
                    disabled={!validTopN || isPreviewing || isConfirming}
                    onClick={() => void handlePreview()}
                  >
                    Preview
                  </Button>
                </div>

                {preview && (
                  <div className="space-y-4 border-t border-border pt-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                          Shortlisted ({preview.shortlisted.length})
                        </p>
                        {preview.shortlisted.length === 0 ? (
                          <p className="mt-1 text-xs text-muted">None</p>
                        ) : (
                          <ul className="mt-1 space-y-1 text-sm text-text">
                            {preview.shortlisted.map((item) => (
                              <li key={item.applicationId} className="break-words">
                                {item.candidateName}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                          Rejected ({preview.rejected.length})
                        </p>
                        {preview.rejected.length === 0 ? (
                          <p className="mt-1 text-xs text-muted">None</p>
                        ) : (
                          <ul className="mt-1 space-y-1 text-sm text-text">
                            {preview.rejected.map((item) => (
                              <li key={item.applicationId} className="break-words">
                                {item.candidateName}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                          Skipped ({preview.skipped.length})
                        </p>
                        {preview.skipped.length === 0 ? (
                          <p className="mt-1 text-xs text-muted">None</p>
                        ) : (
                          <ul className="mt-1 space-y-1 text-sm text-text">
                            {preview.skipped.map((item) => (
                              <li key={item.applicationId} className="break-words">
                                {item.candidateName}
                                {item.reason ? ` (${item.reason})` : ''}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-2 rounded-control border border-border bg-surface p-3 text-sm text-text">
                      <AlertTriangle
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-amber-600"
                        size={16}
                      />
                      <p>
                        <strong>Warning:</strong> Rejections are final and
                        status-change emails will be sent to all shortlisted and
                        rejected candidates.
                      </p>
                    </div>

                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="danger"
                        loading={isConfirming}
                        disabled={!canConfirmPreview || isConfirming}
                        onClick={() => void handleConfirm()}
                      >
                        Confirm
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {ranking.notRanked.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-text">
                Not ranked ({ranking.notRanked.length})
              </h3>
              <ul className="divide-y divide-border rounded-control border border-border bg-page">
                {ranking.notRanked.map((item) => (
                  <li
                    key={item.applicationId}
                    className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-text">
                        {item.candidateName}
                      </p>
                      <p className="break-all text-xs text-muted">
                        {item.candidateEmail}
                      </p>
                    </div>
                    <p className="text-xs text-muted sm:text-right">
                      {item.reason}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted">
          No ranking run yet. Click <strong>Start ranking</strong> to analyze
          eligible applicants.
        </p>
      )}
    </Card>
  )
}
