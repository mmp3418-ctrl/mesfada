import { AlertCircle, Inbox } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export function LoadingBlock({ label }: { label: string }) {
  return (
    <div className="panel-surface flex min-h-48 flex-col items-center justify-center gap-3 p-8">
      <span className="size-8 animate-spin rounded-full border-2 border-brand border-r-transparent" />
      <p className="text-sm font-medium text-ink-soft">{label}</p>
    </div>
  )
}

export function EmptyBlock({
  title,
  action,
}: {
  title: string
  action?: React.ReactNode
}) {
  return (
    <div className="panel-surface flex min-h-48 flex-col items-center justify-center gap-3 p-8 text-center">
      <Inbox className="size-8 text-brand" strokeWidth={1.75} />
      <p className="max-w-md text-sm font-medium text-ink-soft">{title}</p>
      {action}
    </div>
  )
}

export function ErrorBlock({
  message,
  onRetry,
  retryLabel,
}: {
  message: string
  onRetry?: () => void
  retryLabel: string
}) {
  return (
    <div className="panel-surface flex min-h-48 flex-col items-center justify-center gap-3 border-danger/30 p-8 text-center">
      <AlertCircle className="size-8 text-danger" strokeWidth={1.75} />
      <p className="max-w-md text-sm font-medium text-danger">{message}</p>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
    </div>
  )
}
