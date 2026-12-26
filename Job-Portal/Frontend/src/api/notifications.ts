// Provides API helpers for listing notifications, unread counts, and read updates.
import client from './client'
import type { Page } from '../types/api'
import type {
  NotificationResponse,
  UnreadCountResponse,
} from '../types/notification'

export async function getNotifications(
  page = 0,
  size = 10,
  signal?: AbortSignal,
): Promise<Page<NotificationResponse>> {
  const response = await client.get<Page<NotificationResponse>>(
    '/notifications',
    {
      params: { page, size, sort: 'createdAt,desc' },
      ...(signal ? { signal } : {}),
    },
  )

  return response.data
}

export async function getUnreadNotificationCount(
  signal?: AbortSignal,
): Promise<number> {
  const response = await client.get<UnreadCountResponse>(
    '/notifications/unread-count',
    signal ? { signal } : undefined,
  )

  return response.data.count
}

export async function markNotificationAsRead(
  id: number,
): Promise<NotificationResponse> {
  const response = await client.patch<NotificationResponse>(
    `/notifications/${id}/read`,
  )

  return response.data
}

export async function markAllNotificationsAsRead(): Promise<void> {
  await client.patch('/notifications/read-all')
}
