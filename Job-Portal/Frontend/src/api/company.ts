// Reads and saves the authenticated recruiter's company profile.
import client, { toApiError } from './client'
import type { CompanyRequest, CompanyResponse } from '../types/company'

export async function getMyCompany(
  signal?: AbortSignal,
): Promise<CompanyResponse | null> {
  try {
    const response = await client.get<CompanyResponse | null>(
      '/recruiters/me/company',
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

export async function saveMyCompany(
  company: CompanyRequest,
): Promise<{ company: CompanyResponse; created: boolean }> {
  const response = await client.put<CompanyResponse>(
    '/recruiters/me/company',
    company,
  )

  return {
    company: response.data,
    created: response.status === 201,
  }
}
