// Loads and updates the authenticated recruiter's profile details.
import client from './client'
import type {
  RecruiterProfileRequest,
  RecruiterProfileResponse,
} from '../types/recruiterProfile'

export async function getMyRecruiterProfile(
  signal?: AbortSignal,
): Promise<RecruiterProfileResponse> {
  const response = await client.get<RecruiterProfileResponse>(
    '/recruiters/me/profile',
    signal ? { signal } : undefined,
  )
  return response.data
}

export async function updateMyRecruiterProfile(
  request: RecruiterProfileRequest,
): Promise<RecruiterProfileResponse> {
  const response = await client.put<RecruiterProfileResponse>(
    '/recruiters/me/profile',
    request,
  )
  return response.data
}
