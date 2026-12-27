// Modal for running and viewing AI-powered resume analysis with an optional pasted job description.
import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { toApiError } from '../../api/client'
import { analyzeResume, getLatestResumeAnalysis } from '../../api/resumes'
import type { ResumeAnalysisResponse, ResumeResponse } from '../../types/resume'
import { Button } from '../ui/Button'
import { ErrorMessage } from '../ui/ErrorMessage'
import { Modal } from '../ui/Modal'
import { Textarea } from '../ui/Textarea'

const MAX_JD_LENGTH = 10000

type ResumeAnalysisModalProps = {
  resume: ResumeResponse | null
  onClose: () => void
}

function formatAnalyzedAt(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function toFriendlyAnalysisError(error: unknown): string {
  const apiError = toApiError(error)

  switch (apiError.status) {
    case 0:
      return 'Cannot reach the server. Please check your connection and try again.'
    case 400:
      return (
        apiError.message ||
        'Could not analyze this PDF. Make sure it contains selectable text (not a scanned image) and that consent is checked.'
      )
    case 429:
      return 'AI analysis rate limit reached. Please wait a moment and try again.'
    case 502:
      return 'The AI analysis service returned an invalid response. Please try again later.'
    case 503:
      return 'AI resume analysis is currently unavailable. Please try again later.'
    case 504:
      return 'AI analysis timed out. Please try again.'
    default:
      return apiError.message || 'Could not complete resume analysis.'
  }
}

export function ResumeAnalysisModal({
  resume,
  onClose,
}: ResumeAnalysisModalProps) {
  const [jobDescription, setJobDescription] = useState('')
  const [consent, setConsent] = useState(false)
  const [analysis, setAnalysis] = useState<ResumeAnalysisResponse | null>(null)
  const [isLoadingSaved, setIsLoadingSaved] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!resume) {
      return
    }

    setJobDescription('')
    setConsent(false)
    setAnalysis(null)
    setErrorMessage('')

    const controller = new AbortController()
    let active = true

    setIsLoadingSaved(true)
    getLatestResumeAnalysis(resume.id, undefined, controller.signal)
      .then((saved) => {
        if (active && !controller.signal.aborted) {
          setAnalysis(saved)
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setErrorMessage(toFriendlyAnalysisError(error))
        }
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setIsLoadingSaved(false)
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [resume])

  async function handleAnalyze() {
    if (!resume || !consent || isAnalyzing) {
      return
    }

    const trimmedJd = jobDescription.trim()
    setIsAnalyzing(true)
    setErrorMessage('')

    try {
      const result = await analyzeResume(resume.id, {
        consent: true,
        ...(trimmedJd ? { jobDescription: trimmedJd } : {}),
      })
      setAnalysis(result)
    } catch (error: unknown) {
      setErrorMessage(toFriendlyAnalysisError(error))
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <Modal
      open={resume !== null}
      title="AI resume analysis"
      description={resume ? resume.originalFileName : undefined}
      onClose={() => {
        if (!isAnalyzing) {
          onClose()
        }
      }}
    >
      <div className="space-y-5">
        <div>
          <Textarea
            id="analysis-job-description"
            label="Job description (optional)"
            placeholder="Paste the job description here to compare your resume against it, or leave blank for a general review..."
            rows={5}
            maxLength={MAX_JD_LENGTH}
            value={jobDescription}
            disabled={isAnalyzing}
            onChange={(event) => {
              setJobDescription(event.target.value)
              setErrorMessage('')
            }}
          />
          <p className="mt-1 text-right text-xs text-muted">
            {jobDescription.length}/{MAX_JD_LENGTH}
          </p>
        </div>

        <label
          htmlFor="analysis-consent"
          className="flex cursor-pointer items-start gap-2.5 rounded-control border border-border bg-page p-3 text-sm text-text"
        >
          <input
            id="analysis-consent"
            type="checkbox"
            checked={consent}
            disabled={isAnalyzing}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-accent"
          />
          <span>
            I consent to sending my resume text (with personal details masked)
            to Google Gemini for AI analysis.
          </span>
        </label>

        {errorMessage && (
          <ErrorMessage title="Analysis failed" message={errorMessage} />
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={isAnalyzing}
            onClick={onClose}
          >
            Close
          </Button>
          <Button
            type="button"
            disabled={!consent || isAnalyzing || isLoadingSaved}
            loading={isAnalyzing}
            onClick={() => void handleAnalyze()}
          >
            {isAnalyzing ? (
              'Analyzing...'
            ) : (
              <>
                <Sparkles aria-hidden="true" size={16} />
                Analyze
              </>
            )}
          </Button>
        </div>

        {isLoadingSaved ? (
          <p className="text-sm text-muted">Checking for saved analysis…</p>
        ) : analysis ? (
          <div className="space-y-4 rounded-control border border-border bg-page p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Score
                </p>
                <p className="text-2xl font-bold text-text">
                  {analysis.score}
                  <span className="text-sm font-normal text-muted"> / 100</span>
                </p>
              </div>
              <p className="text-xs text-muted">
                Analyzed{' '}
                <time dateTime={analysis.createdAt}>
                  {formatAnalyzedAt(analysis.createdAt)}
                </time>
              </p>
            </div>

            <div
              className="h-2 w-full overflow-hidden rounded-full bg-border"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${Math.min(100, Math.max(0, analysis.score))}%` }}
              />
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-text">Strengths</h3>
              <p className="whitespace-pre-wrap break-words text-sm text-muted">
                {analysis.strengths}
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-text">Missing skills</h3>
              <p className="whitespace-pre-wrap break-words text-sm text-muted">
                {analysis.missingSkills}
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-text">Suggestions</h3>
              <p className="whitespace-pre-wrap break-words text-sm text-muted">
                {analysis.suggestions}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted">
            No saved general analysis yet. Optionally paste a job description,
            check the consent box, and click Analyze.
          </p>
        )}
      </div>
    </Modal>
  )
}
