// Reads and saves the authenticated candidate's profile using backend DTOs.
import client, { toApiError } from './client'
import type {
  CandidateProfileRequest,
  CandidateProfileResponse,
} from '../types/candidateProfile'

export async function getMyProfile(
  signal?: AbortSignal,
): Promise<CandidateProfileResponse | null> {
  try {
    const response = await client.get<CandidateProfileResponse | null>(
      '/candidates/me',
      { ...(signal ? { signal } : {}) },
    )

    return response.data || null
  } catch (error: unknown) {
    if (toApiError(error).status === 404) {
      return null
    }

    throw error
  }
}

export async function saveMyProfile(
  profile: CandidateProfileRequest,
): Promise<{ profile: CandidateProfileResponse; created: boolean }> {
  const response = await client.put<CandidateProfileResponse>(
    '/candidates/me',
    profile,
  )

  return {
    profile: response.data,
    created: response.status === 201,
  }
}
