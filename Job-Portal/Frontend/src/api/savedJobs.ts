// Provides API helpers for saving, unsaving, and listing candidate saved jobs.
import client from './client'
import type { Page } from '../types/api'
import type { SavedJobResponse } from '../types/savedJob'

export async function saveJob(jobId: number): Promise<SavedJobResponse> {
  const response = await client.post<SavedJobResponse>(`/saved-jobs/${jobId}`)
  return response.data
}

export async function unsaveJob(jobId: number): Promise<void> {
  await client.delete(`/saved-jobs/${jobId}`)
}

export async function getSavedJobs(
  page = 0,
  size = 10,
  signal?: AbortSignal,
): Promise<Page<SavedJobResponse>> {
  const response = await client.get<Page<SavedJobResponse>>('/saved-jobs', {
    params: { page, size, sort: 'createdAt,desc' },
    ...(signal ? { signal } : {}),
  })

  return response.data
}

export async function getSavedJobIds(
  signal?: AbortSignal,
): Promise<number[]> {
  const response = await client.get<number[]>(
    '/saved-jobs/ids',
    signal ? { signal } : undefined,
  )

  return response.data
}
