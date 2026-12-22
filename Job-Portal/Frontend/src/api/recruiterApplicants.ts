// Retrieves and updates applicants for recruiter-owned jobs.
import client from './client'
import type { Page } from '../types/api'
import type {
  RecruiterApplicantResponse,
  StatusUpdateRequest,
} from '../types/application'

export async function getJobApplicants(
  jobId: number,
  page: number,
  size: number,
  sort: string,
  signal?: AbortSignal,
): Promise<Page<RecruiterApplicantResponse>> {
  const response = await client.get<Page<RecruiterApplicantResponse>>(
    `/jobs/${jobId}/applications`,
    {
      params: { page, size, sort },
      ...(signal ? { signal } : {}),
    },
  )

  return response.data
}

export async function updateApplicantStatus(
  applicationId: number,
  request: StatusUpdateRequest,
): Promise<RecruiterApplicantResponse> {
  const response = await client.patch<RecruiterApplicantResponse>(
    `/applications/${applicationId}/status`,
    request,
  )

  return response.data
}
