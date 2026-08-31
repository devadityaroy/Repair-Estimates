import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { makeId } from '@/utils/id'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastMessage {
  id: string
  type: ToastType
  title: string
  description?: string
  durationMs: number
}

interface ToastContextValue {
  toasts: ToastMessage[]
  showToast: (type: ToastType, title: string, description?: string, durationMs?: number) => void
  dismissToast: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const DEFAULT_DURATION: Record<ToastType, number> = {
  success: 4000,
  info: 4500,
  warning: 6000,
  error: 7000,
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const showToast = useCallback(
    (type: ToastType, title: string, description?: string, durationMs?: number) => {
      const id = makeId('toast')
      const duration = durationMs ?? DEFAULT_DURATION[type]
      setToasts((prev) => [...prev, { id, type, title, description, durationMs: duration }])
      const timer = setTimeout(() => dismissToast(id), duration)
      timers.current.set(id, timer)
    },
    [dismissToast],
  )

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>{children}</ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within a ToastProvider')
  return ctx
}
