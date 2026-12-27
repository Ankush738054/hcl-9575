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
          <div className="dark-bento-glow space-y-5 rounded-[20px] border border-ink-border p-5 text-ink-fg">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className="grid size-20 shrink-0 place-items-center rounded-full"
                  style={{
                    background: `conic-gradient(var(--accent-light) ${Math.min(100, Math.max(0, analysis.score)) * 3.6}deg, rgb(255 255 255 / 0.14) 0deg)`,
                  }}
                >
                  <div className="grid size-16 place-items-center rounded-full bg-ink-surface text-center">
                    <span className="text-xl font-extrabold leading-none text-ink-fg">
                      {analysis.score}
                    </span>
                    <span className="text-[9px] font-semibold text-ink-muted">
                      / 100
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-accent-light">
                    Resume score
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-ink-fg">
                    {analysis.score >= 80
                      ? 'Strong match'
                      : analysis.score >= 60
                        ? 'Good foundation'
                        : 'Needs polish'}
                  </p>
                </div>
              </div>
              <p className="text-[11px] font-medium text-ink-muted">
                Analyzed{' '}
                <time dateTime={analysis.createdAt}>
                  {formatAnalyzedAt(analysis.createdAt)}
                </time>
              </p>
            </div>

            <div className="space-y-3 border-t border-white/10 pt-4 text-sm">
              <div className="space-y-1">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-accent-light">
                  Strengths
                </h3>
                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink-fg/90">
                  {analysis.strengths}
                </p>
              </div>

              <div className="space-y-1">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-pink">
                  Missing skills
                </h3>
                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink-fg/90">
                  {analysis.missingSkills}
                </p>
              </div>

              <div className="space-y-1">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-lavender">
                  Suggestions
                </h3>
                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-ink-fg/90">
                  {analysis.suggestions}
                </p>
              </div>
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
