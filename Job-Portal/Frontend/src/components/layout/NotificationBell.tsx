// Renders a navbar notification bell with unread polling and a dropdown feed.
import { Bell, CheckCheck } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../../api/notifications'
import { useAuth } from '../../context/AuthContext'
import type { Role } from '../../types/enums'
import type { NotificationResponse } from '../../types/notification'
import { Spinner } from '../ui/Spinner'

const POLL_INTERVAL_MS = 60_000
const DROPDOWN_PAGE_SIZE = 10

function getNotificationTargetPath(role: Role | null): string {
  if (role === 'CANDIDATE') {
    return '/candidate/applications'
  }

  if (role === 'RECRUITER') {
    return '/recruiter/jobs'
  }

  if (role === 'ADMIN') {
    return '/admin'
  }

  return '/'
}

function formatNotificationTime(dateString: string): string {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) {
    return 'Recently'
  }

  const diffMs = Math.max(0, Date.now() - date.getTime())
  const diffMinutes = Math.floor(diffMs / 60_000)

  if (diffMinutes < 1) {
    return 'Just now'
  }

  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`
  }

  const diffHours = Math.floor(diffMinutes / 60)

  if (diffHours < 24) {
    return `${diffHours}h ago`
  }

  const diffDays = Math.floor(diffHours / 24)

  if (diffDays < 7) {
    return `${diffDays}d ago`
  }

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export function NotificationBell() {
  const { role } = useAuth()
  const navigate = useNavigate()
  const containerRef = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [items, setItems] = useState<NotificationResponse[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isMarkingAll, setIsMarkingAll] = useState(false)

  const fetchUnreadCount = useCallback(async (signal?: AbortSignal) => {
    try {
      const count = await getUnreadNotificationCount(signal)
      setUnreadCount(count)
    } catch {
      // Ignore silent polling errors so navbar remains usable.
    }
  }, [])

  const loadNotifications = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const page = await getNotifications(0, DROPDOWN_PAGE_SIZE)
      setItems(page.content)
    } catch {
      setError('Could not load notifications. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let intervalId: number | null = null

    const stopPolling = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId)
        intervalId = null
      }
    }

    const startPolling = () => {
      stopPolling()

      if (document.visibilityState === 'visible') {
        void fetchUnreadCount(controller.signal)
        intervalId = window.setInterval(() => {
          if (document.visibilityState === 'visible') {
            void fetchUnreadCount(controller.signal)
          }
        }, POLL_INTERVAL_MS)
      }
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        startPolling()
      } else {
        stopPolling()
      }
    }

    startPolling()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      controller.abort()
      stopPolling()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [fetchUnreadCount])

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const handleMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleToggle = () => {
    const nextOpen = !isOpen
    setIsOpen(nextOpen)

    if (nextOpen) {
      void loadNotifications()
      void fetchUnreadCount()
    }
  }

  const handleMarkAllRead = async () => {
    if (isMarkingAll || unreadCount === 0) {
      return
    }

    setIsMarkingAll(true)
    setError(null)

    try {
      await markAllNotificationsAsRead()
      setItems((prev) => prev.map((item) => ({ ...item, read: true })))
      setUnreadCount(0)
    } catch {
      setError('Could not mark notifications as read.')
    } finally {
      setIsMarkingAll(false)
    }
  }

  const handleItemClick = async (notification: NotificationResponse) => {
    setIsOpen(false)

    if (!notification.read) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === notification.id ? { ...item, read: true } : item,
        ),
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))

      try {
        await markNotificationAsRead(notification.id)
      } catch {
        // Refresh unread count quietly if server update fails.
        void fetchUnreadCount()
      }
    }

    navigate(getNotificationTargetPath(role))
  }

  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount)

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : 'Notifications'
        }
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title="Notifications"
        onClick={handleToggle}
        className="relative inline-grid size-12 shrink-0 place-items-center rounded-control border border-border bg-surface text-muted transition-[background-color,border-color,color] duration-150 hover:bg-page hover:text-accent-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        <Bell aria-hidden="true" size={20} />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-pill bg-accent px-1.5 py-0.5 text-[11px] font-bold leading-none text-accent-fg"
          >
            {badgeLabel}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Recent notifications"
          className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-card border border-border bg-surface shadow-soft"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-sm font-bold text-text">Notifications</h2>
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              disabled={isMarkingAll || unreadCount === 0}
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text transition-opacity hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCheck aria-hidden="true" size={14} />
              Mark all as read
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Spinner size="sm" />
              </div>
            ) : error ? (
              <div className="px-4 py-6 text-center">
                <p className="text-sm text-danger">{error}</p>
                <button
                  type="button"
                  onClick={() => void loadNotifications()}
                  className="mt-2 text-xs font-semibold text-accent-text hover:underline"
                >
                  Retry
                </button>
              </div>
            ) : items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted">
                No notifications yet.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleItemClick(item)}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-page focus-visible:bg-page focus-visible:outline-none ${
                        item.read ? 'bg-surface' : 'bg-accent-soft'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 size-2 shrink-0 rounded-pill ${
                          item.read ? 'bg-transparent' : 'bg-accent'
                        }`}
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-sm leading-snug text-text ${
                            item.read ? 'font-normal' : 'font-semibold'
                          }`}
                        >
                          {item.message}
                        </span>
                        <span className="mt-1 block text-xs text-muted">
                          {formatNotificationTime(item.createdAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
