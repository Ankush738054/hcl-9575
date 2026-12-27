// Submits applications and retrieves the authenticated candidate's applications.
import client from './client'
import type { Page } from '../types/api'
import type {
  ApplicationRequest,
  ApplicationResponse,
} from '../types/application'

const APPLICATIONS_PAGE_SIZE = 50

export async function applyToJob(
  jobId: number,
  resumeId: number,
  coverNote?: string,
  aiConsent = false,
): Promise<ApplicationResponse> {
  const request: ApplicationRequest = { resumeId, aiConsent }
  const normalizedCoverNote = coverNote?.trim()

  if (normalizedCoverNote) {
    request.coverNote = normalizedCoverNote
  }

  const response = await client.post<ApplicationResponse>(
    `/jobs/${jobId}/applications`,
    request,
  )

  return response.data
}

export async function getMyApplications(
  page = 0,
  signal?: AbortSignal,
): Promise<Page<ApplicationResponse>> {
  const response = await client.get<Page<ApplicationResponse>>(
    '/applications/me',
    {
      params: { page, size: APPLICATIONS_PAGE_SIZE },
      ...(signal ? { signal } : {}),
    },
  )

  return response.data
}

export async function withdrawApplication(
  id: number,
): Promise<ApplicationResponse> {
  const response = await client.patch<ApplicationResponse>(
    `/applications/${id}/withdraw`,
  )

  return response.data
}
