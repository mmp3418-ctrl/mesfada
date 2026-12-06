import { useId, useRef, useState } from 'react'
import { ImagePlus, Trash2, Upload } from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'

interface ImageDropzoneProps {
  value: string | null
  uploading: boolean
  progress: number
  disabled?: boolean
  error?: string | null
  onSelect: (file: File) => void
  onRemove: () => void
}

export function ImageDropzone({
  value,
  uploading,
  progress,
  disabled,
  error,
  onSelect,
  onRemove,
}: ImageDropzoneProps) {
  const { t } = useLanguage()
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  function handleFiles(files: FileList | null) {
    const file = files?.[0]
    if (!file) return
    onSelect(file)
  }

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          if (!disabled && !uploading) handleFiles(e.dataTransfer.files)
        }}
        onClick={() => {
          if (!disabled && !uploading) inputRef.current?.click()
        }}
        className={`relative overflow-hidden rounded-xl border-2 border-dashed p-5 transition duration-200 ${
          dragOver
            ? 'border-brand bg-brand/10'
            : 'border-border-subtle bg-surface-muted/70 hover:border-brand/50'
        } ${disabled || uploading ? 'pointer-events-none opacity-70' : 'cursor-pointer'}`}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={disabled || uploading}
          onChange={(e) => {
            handleFiles(e.target.files)
            e.currentTarget.value = ''
          }}
        />

        {value ? (
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <div className="size-28 overflow-hidden rounded-lg border border-border-subtle bg-canvas shadow-panel">
              <img
                src={value}
                alt=""
                className="size-full object-cover"
                onError={(e) => {
                  ;(e.currentTarget as HTMLImageElement).style.opacity = '0.35'
                }}
              />
            </div>
            <div className="min-w-0 flex-1 text-center sm:text-start">
              <p className="text-sm font-bold text-charcoal">{t('common.preview')}</p>
              <p className="mt-1 text-xs text-muted">{t('common.replaceImage')}</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand/15 text-brand">
              <ImagePlus className="size-6" />
            </span>
            <p className="max-w-sm text-sm font-semibold text-charcoal">
              {t('common.dropHint')}
            </p>
            <span className="inline-flex items-center gap-2 rounded-md bg-brand px-3 py-2 text-xs font-bold text-canvas">
              <Upload className="size-3.5" />
              {t('common.upload')}
            </span>
          </div>
        )}

        {uploading ? (
          <div className="absolute inset-x-0 bottom-0 bg-scrim/75 px-4 py-3 text-white backdrop-blur-sm">
            <div className="mb-2 flex items-center justify-between text-xs font-bold">
              <span>{t('common.uploading')}</span>
              <span className="tabular-nums">{Math.round(progress)}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full brand-bar transition-[width] duration-200"
                style={{ width: `${Math.max(4, Math.min(100, progress))}%` }}
              />
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {value ? (
          <Button
            type="button"
            variant="ghost"
            className="text-danger"
            disabled={disabled || uploading}
            onClick={(e) => {
              e.stopPropagation()
              onRemove()
            }}
          >
            <Trash2 className="size-4" />
            {t('common.removeImage')}
          </Button>
        ) : null}
        {error ? (
          <p className="text-xs font-medium text-danger" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  )
}
