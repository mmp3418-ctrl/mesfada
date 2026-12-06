import { X } from 'lucide-react'
import { useToast } from '@/context/ToastContext'

const toneClass = {
  success: 'border-success/30 bg-[#edf8f1] text-success',
  error: 'border-danger/30 bg-[#fdeeee] text-danger',
  info: 'border-brand/30 bg-[#fff4ec] text-charcoal',
} as const

export function ToastStack() {
  const { toasts, dismiss } = useToast()

  if (toasts.length === 0) return null

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-lg border px-4 py-3 shadow-panel ${toneClass[toast.tone]}`}
        >
          <p className="text-sm font-semibold">{toast.message}</p>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            className="shrink-0 rounded p-1 opacity-70 hover:opacity-100"
            aria-label="Dismiss"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
