// Fetches aggregated statistics for the authenticated recruiter.
import client from './client'
import type { RecruiterStatsResponse } from '../types/recruiterStats'

export async function getRecruiterStats(
  signal?: AbortSignal,
): Promise<RecruiterStatsResponse> {
  const response = await client.get<RecruiterStatsResponse>(
    '/recruiter/stats',
    signal ? { signal } : undefined,
  )

  return response.data
}
