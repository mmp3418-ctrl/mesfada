import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Droplets,
  FileText,
  Gift,
  MapPin,
  MessageCircle,
  Package,
  PhoneCall,
  Star,
} from 'lucide-react'
import { ErrorBlock, LoadingBlock } from '@/components/ui/StateBlock'
import { useLanguage } from '@/context/LanguageContext'
import { getContactSettings } from '@/services/contactService'
import { listLoyaltyLedger } from '@/services/loyaltyService'
import { listProducts } from '@/services/productService'
import type {
  ContactSettings,
  LoyaltyLedgerEntry,
  Product,
} from '@/types/database'
import { friendlyError } from '@/utils/errors'

export function OverviewPage() {
  const { locale, t } = useLanguage()
  const [products, setProducts] = useState<Product[] | null>(null)
  const [contact, setContact] = useState<ContactSettings | null>(null)
  const [ledger, setLedger] = useState<LoyaltyLedgerEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    setProducts(null)
    setContact(null)
    setLedger(null)
    try {
      const [rows, settings, ledgerRows] = await Promise.all([
        listProducts(),
        getContactSettings(),
        listLoyaltyLedger(),
      ])
      setProducts(rows)
      setContact(settings)
      setLedger(ledgerRows)
    } catch (err) {
      setError(friendlyError(err, t('common.error')))
    }
  }, [t])

  useEffect(() => {
    void load()
  }, [load])

  if (error) {
    return (
      <ErrorBlock
        message={error}
        onRetry={() => void load()}
        retryLabel={t('common.retry')}
      />
    )
  }

  if (!products || !contact || !ledger) {
    return <LoadingBlock label={t('common.loading')} />
  }

  const featured = products.filter((p) => p.is_featured).length
  const inStock = products.filter((p) => p.in_stock).length
  const pendingLoyalty = ledger.filter((row) => row.status === 'pending').length

  const cards = [
    {
      label: t('overview.products'),
      value: String(products.length),
      icon: Package,
      tone: 'from-brand to-brand-gold',
    },
    {
      label: t('overview.featured'),
      value: String(featured),
      icon: Star,
      tone: 'from-brand-gold to-precision',
    },
    {
      label: t('overview.inStock'),
      value: String(inStock),
      icon: Droplets,
      tone: 'from-precision to-brand',
    },
    {
      label: t('overview.pendingLoyalty'),
      value: String(pendingLoyalty),
      icon: Gift,
      tone: 'from-brand to-precision',
    },
  ]

  const quick = [
    { to: '/products', label: t('overview.quickProducts'), icon: Droplets },
    { to: '/loyalty', label: t('overview.quickLoyalty'), icon: Gift },
    { to: '/content', label: t('overview.quickContent'), icon: FileText },
    { to: '/contact', label: t('overview.quickContact'), icon: PhoneCall },
  ]

  return (
    <div className="space-y-6">
      <div className="panel-surface relative overflow-hidden p-6 md:p-8">
        <div className="absolute inset-y-0 start-0 w-1.5 accent-rail" />
        <p className="text-sm font-bold uppercase tracking-wide text-brand">
          {t('brand.name')} · {t('brand.admin')}
        </p>
        <h2 className="mt-2 max-w-2xl text-2xl font-extrabold leading-tight text-obsidian md:text-3xl">
          {t('overview.title')}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft md:text-base">
          {t('overview.subtitle')}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="panel-surface panel-surface-interactive relative overflow-hidden p-5"
          >
            <div
              className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${card.tone}`}
            />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted">
                  {card.label}
                </p>
                <p className="mt-2 text-3xl font-extrabold tabular-nums text-obsidian">
                  {card.value}
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-lg bg-surface-silver text-brand">
                <card.icon className="size-5" />
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel-surface panel-surface-interactive p-5">
          <div className="flex items-center gap-2 text-brand">
            <MessageCircle className="size-5" />
            <h3 className="text-sm font-extrabold text-obsidian">
              {t('overview.orderWa')}
            </h3>
          </div>
          <p
            className="mt-3 text-2xl font-extrabold tabular-nums text-charcoal"
            dir="ltr"
          >
            {contact.order_whatsapp_display}
          </p>
          <p className="mt-1 text-sm text-muted tabular-nums" dir="ltr">
            {contact.order_whatsapp_number}
          </p>
        </div>

        <div className="panel-surface panel-surface-interactive p-5">
          <div className="flex items-center gap-2 text-brand">
            <MapPin className="size-5" />
            <h3 className="text-sm font-extrabold text-obsidian">
              {t('overview.location')}
            </h3>
          </div>
          <p className="mt-3 text-lg font-bold leading-snug text-charcoal">
            {locale === 'ar' ? contact.location_ar : contact.location_en}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            {locale === 'ar'
              ? contact.working_hours_ar
              : contact.working_hours_en}
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {quick.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="panel-surface panel-surface-interactive flex min-h-14 items-center gap-3 px-4 py-3"
          >
            <span className="flex size-10 items-center justify-center rounded-md bg-brand text-canvas">
              <item.icon className="size-5" />
            </span>
            <span className="text-sm font-extrabold text-charcoal">
              {item.label}
            </span>
          </Link>
        ))}
      </div>

    </div>
  )
}
