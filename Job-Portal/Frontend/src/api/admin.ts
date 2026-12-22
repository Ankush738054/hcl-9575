// Provides typed access to the admin statistics and user endpoints.
import client from './client'
import type { Page } from '../types/api'
import type {
  AdminStatsResponse,
  AdminUserResponse,
  AdminUserSearchParams,
} from '../types/admin'

export async function getAdminStats(
  signal?: AbortSignal,
): Promise<AdminStatsResponse> {
  const response = await client.get<AdminStatsResponse>('/admin/stats', {
    ...(signal ? { signal } : {}),
  })

  return response.data
}

export async function getAdminUsers(
  params: AdminUserSearchParams,
  signal?: AbortSignal,
): Promise<Page<AdminUserResponse>> {
  const response = await client.get<Page<AdminUserResponse>>('/admin/users', {
    params,
    ...(signal ? { signal } : {}),
  })

  return response.data
}

export async function updateAdminUserStatus(
  id: number,
  active: boolean,
): Promise<AdminUserResponse> {
  const response = await client.patch<AdminUserResponse>(
    `/admin/users/${id}/status`,
    { active },
  )

  return response.data
}
