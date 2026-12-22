// Retrieves recruiter job pages and closes an open job.
import client from './client'
import type { Page } from '../types/api'
import type { JobResponse, RecruiterJobResponse } from '../types/job'

const RECRUITER_JOBS_PAGE_SIZE = 50

export async function getMyJobs(
  page = 0,
  signal?: AbortSignal,
): Promise<Page<RecruiterJobResponse>> {
  const response = await client.get<Page<RecruiterJobResponse>>(
    '/recruiter/jobs',
    {
      params: { page, size: RECRUITER_JOBS_PAGE_SIZE },
      ...(signal ? { signal } : {}),
    },
  )

  return response.data
}

export async function closeJob(id: number): Promise<JobResponse> {
  const response = await client.patch<JobResponse>(`/jobs/${id}/close`)

  return response.data
}
