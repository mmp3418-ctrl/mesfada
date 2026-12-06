import { NavLink } from 'react-router-dom'
import {
  Droplets,
  LayoutDashboard,
  FileText,
  PhoneCall,
  X,
} from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'

const links = [
  { to: '/', icon: LayoutDashboard, key: 'nav.overview' as const, end: true },
  { to: '/products', icon: Droplets, key: 'nav.products' as const },
  { to: '/content', icon: FileText, key: 'nav.content' as const },
  { to: '/contact', icon: PhoneCall, key: 'nav.contact' as const },
]

interface SidebarProps {
  open: boolean
  onClose: () => void
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { t } = useLanguage()

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-scrim/40 transition duration-200 lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden={!open}
      />

      <aside
        className={`fixed inset-y-0 start-0 z-50 flex w-[18rem] flex-col border-e border-border-subtle bg-surface-elevated transition duration-200 lg:static lg:translate-x-0 ${
          open
            ? 'translate-x-0'
            : 'max-lg:-translate-x-full max-lg:rtl:translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-4">
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold leading-tight text-obsidian">
              <span className="text-brand">{t('brand.name')}</span>
            </p>
            <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-muted">
              {t('brand.admin')}
            </p>
          </div>
          <button
            type="button"
            className="rounded-md p-2 text-charcoal hover:bg-surface-muted lg:hidden"
            onClick={onClose}
            aria-label={t('nav.closeMenu')}
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1.5 p-3">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold transition duration-200 ${
                  isActive
                    ? 'bg-gradient-to-l from-brand/15 via-brand-gold/10 to-transparent text-obsidian'
                    : 'text-ink-soft hover:bg-surface-muted hover:text-charcoal'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex size-9 items-center justify-center rounded-md transition duration-200 ${
                      isActive
                        ? 'bg-brand text-canvas shadow-sm'
                        : 'bg-surface-silver text-charcoal'
                    }`}
                  >
                    <link.icon className="size-5" strokeWidth={2} />
                  </span>
                  <span className="truncate leading-snug">{t(link.key)}</span>
                  {isActive ? (
                    <span className="ms-auto h-8 w-1 rounded-full accent-rail" />
                  ) : null}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-border-subtle p-4">
          <div className="rounded-lg border border-border-subtle bg-surface-muted px-3 py-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
              {t('brand.admin')}
            </p>
            <p className="mt-1 text-xs font-semibold text-success">
              {t('common.statusReady')}
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
