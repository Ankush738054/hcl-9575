// Provides transient status toasts through ToastProvider and useToast.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react'

export type ToastVariant = 'success' | 'error' | 'info'

type ToastEntry = {
  id: number
  message: string
  variant: ToastVariant
}

type ToastContextValue = {
  showToast: (message: string, variant?: ToastVariant) => void
}

type ToastProviderProps = {
  children: ReactNode
}

const ToastContext = createContext<ToastContextValue | null>(null)

const variantClasses: Record<ToastVariant, string> = {
  success: 'border-success/20 bg-success-soft text-success',
  error: 'border-danger/20 bg-danger-soft text-danger',
  info: 'border-info/20 bg-info-soft text-info',
}

const variantIcons = {
  success: CheckCircle2,
  error: CircleAlert,
  info: Info,
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastEntry[]>([])
  const nextId = useRef(0)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const dismissToast = useCallback((id: number) => {
    const timer = timers.current.get(id)

    if (timer !== undefined) {
      clearTimeout(timer)
      timers.current.delete(id)
    }

    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback(
    (message: string, variant: ToastVariant = 'success') => {
      const id = nextId.current + 1
      nextId.current = id
      setToasts((current) => [...current, { id, message, variant }])

      const timer = setTimeout(() => {
        timers.current.delete(id)
        setToasts((current) => current.filter((toast) => toast.id !== id))
      }, 4000)

      timers.current.set(id, timer)
    },
    [],
  )

  useEffect(
    () => () => {
      for (const timer of timers.current.values()) {
        clearTimeout(timer)
      }

      timers.current.clear()
    },
    [],
  )

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-label="Notifications"
        className="fixed bottom-8 right-8 z-50 flex w-[min(400px,calc(100vw-4rem))] flex-col gap-4"
      >
        {toasts.map((toast) => {
          const Icon = variantIcons[toast.variant]
          const isError = toast.variant === 'error'

          return (
            <div
              key={toast.id}
              className={`flex items-start gap-4 rounded-control border p-4 ${variantClasses[toast.variant]}`}
              role={isError ? 'alert' : 'status'}
            >
              <Icon aria-hidden="true" className="mt-2 shrink-0" size={20} />
              <p className="flex-1 text-sm font-medium">{toast.message}</p>
              <button
                type="button"
                aria-label="Dismiss notification"
                className="inline-grid size-8 shrink-0 place-items-center rounded-control transition-colors duration-150 hover:bg-surface focus-visible:outline-2 focus-visible:outline-current"
                onClick={() => dismissToast(toast.id)}
              >
                <X aria-hidden="true" size={16} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error('useToast must be used within a ToastProvider.')
  }

  return context
}
