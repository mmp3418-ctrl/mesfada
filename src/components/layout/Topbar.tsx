import { Menu, Moon, Sun } from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { useLanguage } from '@/context/LanguageContext'
import { useTheme } from '@/context/ThemeContext'

interface TopbarProps {
  title: string
  subtitle?: string
  onMenu: () => void
}

export function Topbar({ title, subtitle, onMenu }: TopbarProps) {
  const { locale, setLocale, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()

  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-surface-elevated/90 backdrop-blur-md">
      <div className="flex items-start justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-start gap-3">
          <button
            type="button"
            className="mt-0.5 rounded-md border border-border-subtle p-2 text-charcoal hover:bg-surface-muted lg:hidden"
            onClick={onMenu}
            aria-label={t('nav.openMenu')}
          >
            <Menu className="size-5" />
          </button>
          <BrandLogo size="sm" className="mt-0.5 hidden sm:flex" />
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold leading-tight text-obsidian sm:text-2xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-soft">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border-subtle bg-surface-muted px-3 text-xs font-bold text-charcoal transition duration-200 hover:border-brand/40"
            aria-label={t('theme.toggle')}
            title={theme === 'light' ? t('theme.dark') : t('theme.light')}
          >
            {theme === 'light' ? (
              <Moon className="size-4 text-brand" />
            ) : (
              <Sun className="size-4 text-precision" />
            )}
            <span className="hidden sm:inline">
              {theme === 'light' ? t('theme.dark') : t('theme.light')}
            </span>
          </button>

          <div
            className="inline-flex rounded-md border border-border-subtle bg-surface-muted p-1"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLocale('ar')}
              className={`min-h-9 rounded px-3 text-xs font-bold transition duration-200 ${
                locale === 'ar'
                  ? 'bg-obsidian text-canvas'
                  : 'text-ink-soft hover:text-charcoal'
              }`}
            >
              {t('lang.ar')}
            </button>
            <button
              type="button"
              onClick={() => setLocale('en')}
              className={`min-h-9 rounded px-3 text-xs font-bold transition duration-200 ${
                locale === 'en'
                  ? 'bg-obsidian text-canvas'
                  : 'text-ink-soft hover:text-charcoal'
              }`}
            >
              {t('lang.en')}
            </button>
          </div>
        </div>
      </div>
      <div className="h-1 w-full brand-bar" />
    </header>
  )
}
