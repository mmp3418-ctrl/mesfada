import { useState } from 'react'
import { useLanguage } from '@/context/LanguageContext'

type LogoSize = 'sm' | 'md' | 'lg'

interface BrandLogoProps {
  size?: LogoSize
  className?: string
  showWordmark?: boolean
}

const sizeMap: Record<
  LogoSize,
  { box: string; img: string; word: string; sub: string }
> = {
  sm: {
    box: 'size-9',
    img: 'size-7',
    word: 'text-base',
    sub: 'text-[10px]',
  },
  md: {
    box: 'size-11',
    img: 'size-9',
    word: 'text-lg',
    sub: 'text-xs',
  },
  lg: {
    box: 'size-20',
    img: 'size-16',
    word: 'text-2xl',
    sub: 'text-sm',
  },
}

function FallbackEmblem({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="almasfah-logo-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF6A00" />
          <stop offset="55%" stopColor="#FFA500" />
          <stop offset="100%" stopColor="#FFD000" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="url(#almasfah-logo-grad)" />
      <path
        d="M14 40c6-14 12-22 18-22s12 8 18 22"
        stroke="#111111"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M20 40c4-9 8-14 12-14s8 5 12 14"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.9"
      />
      <circle cx="32" cy="44" r="4" fill="#111111" />
    </svg>
  )
}

export function BrandLogo({
  size = 'md',
  className = '',
  showWordmark = false,
}: BrandLogoProps) {
  const { t } = useLanguage()
  const [failed, setFailed] = useState(false)
  const dims = sizeMap[size]

  return (
    <div className={`flex min-w-0 items-center gap-3 ${className}`}>
      <div
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border-subtle bg-canvas shadow-panel ${dims.box}`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 brand-bar" />
        {failed ? (
          <FallbackEmblem className={dims.img} />
        ) : (
          <img
            src="/logo.jpeg"
            alt="المصفاة | Al-Masfah"
            className={`object-contain ${dims.img}`}
            loading="eager"
            decoding="async"
            onError={() => setFailed(true)}
          />
        )}
      </div>

      {showWordmark ? (
        <div className="min-w-0">
          <p
            className={`truncate font-extrabold leading-tight text-obsidian ${dims.word}`}
          >
            <span className="text-brand">{t('brand.name')}</span>
            <span className="ms-1.5 text-ink-soft">| Al-Masfah</span>
          </p>
          <p
            className={`mt-0.5 truncate font-semibold uppercase tracking-wide text-muted ${dims.sub}`}
          >
            {t('brand.admin')}
          </p>
        </div>
      ) : null}
    </div>
  )
}
