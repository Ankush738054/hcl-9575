// Defines TypeScript types for notification API responses.
export type NotificationType =
  | 'APPLICATION_RECEIVED'
  | 'APPLICATION_STATUS_CHANGED'
  | 'APPLICATION_WITHDRAWN'

export type NotificationResponse = {
  id: number
  type: NotificationType
  message: string
  applicationId: number | null
  read: boolean
  createdAt: string
}

export type UnreadCountResponse = {
  count: number
}
