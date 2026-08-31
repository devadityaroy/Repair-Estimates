import { useEffect, useState } from 'react'
import { CheckCircle2, Info, TriangleAlert, X, XCircle } from 'lucide-react'
import type { ToastMessage } from '@/context/ToastContext'

const ICON: Record<ToastMessage['type'], typeof CheckCircle2> = {
  success: CheckCircle2,
  error: XCircle,
  warning: TriangleAlert,
  info: Info,
}

const STYLES: Record<ToastMessage['type'], string> = {
  success: 'border-teal/40 bg-teal-light text-teal',
  error: 'border-rust/40 bg-rust-light text-rust',
  warning: 'border-amber/40 bg-amber-light text-amber',
  info: 'border-case/40 bg-case-light text-case',
}

interface ToastProps {
  toast: ToastMessage
  onDismiss: (id: string) => void
}

export function Toast({ toast, onDismiss }: ToastProps) {
  const [leaving, setLeaving] = useState(false)
  const Icon = ICON[toast.type]

  useEffect(() => {
    const t = setTimeout(() => setLeaving(true), Math.max(0, toast.durationMs - 250))
    return () => clearTimeout(t)
  }, [toast.durationMs])

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border bg-paper-raised p-3.5 shadow-raised transition-all duration-200 ${
        leaving ? 'translate-x-2 opacity-0' : 'translate-x-0 opacity-100'
      }`}
    >
      <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${STYLES[toast.type]}`} aria-hidden>
        <Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{toast.title}</p>
        {toast.description && <p className="mt-0.5 text-xs leading-snug text-slate">{toast.description}</p>}
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="shrink-0 rounded p-0.5 text-slate-light transition-colors hover:text-ink focus:outline-none focus:ring-2 focus:ring-case"
      >
        <X className="h-3.5 w-3.5" strokeWidth={2} />
      </button>
    </div>
  )
}
