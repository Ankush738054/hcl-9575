// Displays and manages the authenticated candidate's uploaded PDF resumes.
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Download, FileText, Sparkles, Trash2, Upload } from 'lucide-react'
import { toApiError } from '../../api/client'
import {
  deleteResume,
  downloadMyResume,
  getMyResumes,
  uploadResume,
} from '../../api/resumes'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { ErrorMessage } from '../ui/ErrorMessage'
import { Modal } from '../ui/Modal'
import { useToast } from '../ui/Toast'
import type { ResumeResponse } from '../../types/resume'
import { ResumeAnalysisModal } from './ResumeAnalysisModal'

const MAX_RESUMES = 2
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  const kb = bytes / 1024
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`
  }
  return `${(kb / 1024).toFixed(2)} MB`
}

function formatUploadedAt(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    date,
  )
}

function validatePdfFile(file: File): string | null {
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return 'Only PDF files (.pdf) are allowed.'
  }
  if (file.type && file.type !== 'application/pdf') {
    return 'Only PDF files (application/pdf) are allowed.'
  }
  if (file.size === 0) {
    return 'Selected file is empty.'
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'File size must not exceed 2MB.'
  }
  return null
}

export function MyResumesSection() {
  const { showToast } = useToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [resumes, setResumes] = useState<ResumeResponse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [actionError, setActionError] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ResumeResponse | null>(null)
  const [analyzeTarget, setAnalyzeTarget] = useState<ResumeResponse | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    setIsLoading(true)
    setLoadError('')
    getMyResumes(controller.signal)
      .then((list) => {
        if (active && !controller.signal.aborted) {
          setResumes(list)
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          const apiError = toApiError(error)
          setLoadError(
            apiError.status === 0
              ? 'Cannot reach the server. Please try again.'
              : apiError.message,
          )
        }
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [retryCount])

  const atLimit = resumes.length >= MAX_RESUMES

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file || isUploading || atLimit) {
      return
    }

    setActionError('')
    const validationError = validatePdfFile(file)
    if (validationError) {
      setActionError(validationError)
      return
    }

    setIsUploading(true)

    try {
      const created = await uploadResume(file)
      setResumes((current) => [created, ...current])
      showToast('Resume uploaded', 'success')
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setActionError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setIsUploading(false)
    }
  }

  async function handleDownload(resume: ResumeResponse) {
    if (downloadingId !== null) {
      return
    }

    setActionError('')
    setDownloadingId(resume.id)

    try {
      await downloadMyResume(resume.id, resume.originalFileName)
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setActionError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setDownloadingId(null)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || isDeleting) {
      return
    }

    setIsDeleting(true)
    setDeleteError('')

    try {
      await deleteResume(deleteTarget.id)
      setResumes((current) =>
        current.filter((resume) => resume.id !== deleteTarget.id),
      )
      setDeleteTarget(null)
      showToast('Resume deleted', 'success')
    } catch (error: unknown) {
      const apiError = toApiError(error)
      setDeleteError(
        apiError.status === 0
          ? 'Cannot reach the server. Please try again.'
          : apiError.message,
      )
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Card className="mt-8 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-text">My resumes</h2>
          <p className="mt-1 text-sm text-muted">
            Upload up to {MAX_RESUMES} PDF resumes (max 2MB each).
          </p>
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            disabled={atLimit || isUploading}
            onChange={(event) => void handleFileChange(event)}
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            loading={isUploading}
            disabled={atLimit || isUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload aria-hidden="true" size={16} />
            Upload PDF
          </Button>
        </div>
      </div>

      {atLimit && (
        <p className="text-xs text-muted">
          You have reached the maximum of {MAX_RESUMES} resumes. Delete one to
          upload another.
        </p>
      )}

      {actionError && (
        <ErrorMessage title="Resume action failed" message={actionError} />
      )}

      {isLoading ? (
        <p className="text-sm text-muted">Loading resumes…</p>
      ) : loadError ? (
        <div className="space-y-3">
          <ErrorMessage title="Could not load resumes" message={loadError} />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setRetryCount((count) => count + 1)}
          >
            Retry
          </Button>
        </div>
      ) : resumes.length === 0 ? (
        <p className="rounded-control border border-dashed border-border bg-page p-5 text-sm text-muted">
          No resumes uploaded yet. Upload a PDF to apply for jobs.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-control border border-border">
          {resumes.map((resume) => (
            <li
              key={resume.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <FileText
                  aria-hidden="true"
                  className="shrink-0 text-accent-text"
                  size={18}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-text">
                    {resume.originalFileName}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatFileSize(resume.fileSize)} · Uploaded{' '}
                    <time dateTime={resume.uploadedAt}>
                      {formatUploadedAt(resume.uploadedAt)}
                    </time>
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setAnalyzeTarget(resume)}
                >
                  <Sparkles aria-hidden="true" size={15} />
                  Analyze
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  loading={downloadingId === resume.id}
                  disabled={downloadingId !== null}
                  onClick={() => void handleDownload(resume)}
                >
                  <Download aria-hidden="true" size={15} />
                  Download
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  disabled={isDeleting}
                  onClick={() => {
                    setDeleteError('')
                    setDeleteTarget(resume)
                  }}
                >
                  <Trash2 aria-hidden="true" size={15} />
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={deleteTarget !== null}
        title="Delete resume"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.originalFileName}"? Existing applications that used this resume will still keep it.`
            : undefined
        }
        onClose={() => {
          if (!isDeleting) {
            setDeleteTarget(null)
          }
        }}
      >
        <div className="space-y-6">
          {deleteError && (
            <ErrorMessage
              title="Could not delete resume"
              message={deleteError}
            />
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={isDeleting}
              disabled={isDeleting}
              onClick={() => void confirmDelete()}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
      <ResumeAnalysisModal
        resume={analyzeTarget}
        onClose={() => setAnalyzeTarget(null)}
      />
    </Card>
  )
}
