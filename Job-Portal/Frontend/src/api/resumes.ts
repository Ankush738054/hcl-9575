// Manages candidate resume uploads, listings, deletions, and authenticated PDF downloads.
import client, { toApiError } from './client'
import type { ApiError } from '../types/api'
import type {
  ResumeAnalysisRequest,
  ResumeAnalysisResponse,
  ResumeResponse,
} from '../types/resume'

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(objectUrl)
}

export async function parseBlobApiError(error: unknown): Promise<ApiError> {
  const apiError = toApiError(error)

  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof error.response === 'object' &&
    error.response !== null &&
    'data' in error.response &&
    error.response.data instanceof Blob
  ) {
    try {
      const text = await error.response.data.text()
      const parsed: unknown = JSON.parse(text)
      if (typeof parsed === 'object' && parsed !== null) {
        const record = parsed as Record<string, unknown>
        if (typeof record.message === 'string') {
          return {
            ...apiError,
            message: record.message,
          }
        }
      }
    } catch {
      // Keep the parsed fallback message from toApiError.
    }
  }

  return apiError
}

export async function getMyResumes(
  signal?: AbortSignal,
): Promise<ResumeResponse[]> {
  const response = await client.get<ResumeResponse[]>(
    '/candidates/me/resumes',
    signal ? { signal } : undefined,
  )
  return response.data
}

export async function uploadResume(file: File): Promise<ResumeResponse> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await client.post<ResumeResponse>(
    '/candidates/me/resumes',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  )
  return response.data
}

export async function deleteResume(id: number): Promise<void> {
  await client.delete(`/candidates/me/resumes/${id}`)
}

async function downloadPdf(url: string, fileName: string): Promise<void> {
  try {
    const response = await client.get<Blob>(url, {
      responseType: 'blob',
    })
    triggerBlobDownload(response.data, fileName)
  } catch (error: unknown) {
    throw await parseBlobApiError(error)
  }
}

export async function downloadMyResume(
  id: number,
  fileName: string,
): Promise<void> {
  await downloadPdf(`/candidates/me/resumes/${id}/download`, fileName)
}

export async function downloadApplicantResume(
  applicationId: number,
  fileName: string,
): Promise<void> {
  await downloadPdf(`/applications/${applicationId}/resume`, fileName)
}

export async function openApplicantResume(
  applicationId: number,
): Promise<void> {
  try {
    const response = await client.get<Blob>(
      `/applications/${applicationId}/resume`,
      { responseType: 'blob' },
    )
    const pdfBlob =
      response.data.type === 'application/pdf'
        ? response.data
        : new Blob([response.data], { type: 'application/pdf' })
    const objectUrl = URL.createObjectURL(pdfBlob)
    const opened = window.open(objectUrl, '_blank', 'noopener,noreferrer')
    if (!opened) {
      const link = document.createElement('a')
      link.href = objectUrl
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      document.body.appendChild(link)
      link.click()
      link.remove()
    }
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
  } catch (error: unknown) {
    throw await parseBlobApiError(error)
  }
}

export async function analyzeResume(
  resumeId: number,
  request: ResumeAnalysisRequest,
): Promise<ResumeAnalysisResponse> {
  const body: ResumeAnalysisRequest = { consent: request.consent }
  if (request.jobId !== undefined) {
    body.jobId = request.jobId
  }
  const jd = request.jobDescription?.trim()
  if (jd) {
    body.jobDescription = jd
  }

  const response = await client.post<ResumeAnalysisResponse>(
    `/candidates/me/resumes/${resumeId}/analysis`,
    body,
  )
  return response.data
}

export async function getLatestResumeAnalysis(
  resumeId: number,
  jobId?: number,
  signal?: AbortSignal,
): Promise<ResumeAnalysisResponse | null> {
  try {
    const response = await client.get<ResumeAnalysisResponse>(
      `/candidates/me/resumes/${resumeId}/analysis`,
      {
        ...(jobId !== undefined ? { params: { jobId } } : {}),
        ...(signal ? { signal } : {}),
      },
    )
    return response.data
  } catch (error: unknown) {
    if (toApiError(error).status === 404) {
      return null
    }
    throw error
  }
}
