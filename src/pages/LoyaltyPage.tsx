import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { TextField, ToggleField } from '@/components/ui/Field'
import { EmptyBlock, ErrorBlock, LoadingBlock } from '@/components/ui/StateBlock'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import {
  createLoyaltyCode,
  deleteLoyaltyCode,
  getLoyaltySettings,
  listLoyaltyCodes,
  listLoyaltyLedger,
  updateLedgerStatus,
  updateLoyaltyCode,
  updateLoyaltySettings,
} from '@/services/loyaltyService'
import type {
  LoyaltyCode,
  LoyaltyLedgerEntry,
  LoyaltyLedgerStatus,
  LoyaltySettings,
} from '@/types/database'
import { friendlyError } from '@/utils/errors'
import { formatLyd, parseLydInput } from '@/utils/money'

type CodeFilter = 'all' | 'active' | 'used'
type LedgerFilter = 'all' | 'pending' | 'approved' | 'rejected'

const DEFAULT_SETTINGS: LoyaltySettings = {
  id: 1,
  min_redeem_points: 500,
  lyd_per_100_points: 5,
  points_per_10_lyd: 1,
  is_redemption_enabled: true,
  updated_at: '',
}

export function LoyaltyPage() {
  const { locale, t } = useLanguage()
  const { push } = useToast()

  const [settings, setSettings] = useState<LoyaltySettings>(DEFAULT_SETTINGS)
  const [minRedeem, setMinRedeem] = useState('500')
  const [lydPer100, setLydPer100] = useState('5')
  const [pointsPer10, setPointsPer10] = useState('1')
  const [redemptionEnabled, setRedemptionEnabled] = useState(true)
  const [settingsSaving, setSettingsSaving] = useState(false)

  const [codes, setCodes] = useState<LoyaltyCode[]>([])
  const [ledger, setLedger] = useState<LoyaltyLedgerEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [codeFilter, setCodeFilter] = useState<CodeFilter>('all')
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('pending')
  const [codeQuery, setCodeQuery] = useState('')
  const [phoneQuery, setPhoneQuery] = useState('')
  const [orderQuery, setOrderQuery] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [codeText, setCodeText] = useState('')
  const [bonusPoints, setBonusPoints] = useState('50')
  const [singleUse, setSingleUse] = useState(true)
  const [active, setActive] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [pendingDelete, setPendingDelete] = useState<LoyaltyCode | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const applySettingsForm = useCallback((row: LoyaltySettings) => {
    setSettings(row)
    setMinRedeem(String(Math.round(Number(row.min_redeem_points) || 500)))
    setLydPer100(String(Number(row.lyd_per_100_points) || 5))
    setPointsPer10(String(Math.round(Number(row.points_per_10_lyd) || 1)))
    setRedemptionEnabled(Boolean(row.is_redemption_enabled))
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [settingsRow, codeRows, ledgerRows] = await Promise.all([
        getLoyaltySettings(),
        listLoyaltyCodes(),
        listLoyaltyLedger(),
      ])
      applySettingsForm(settingsRow)
      setCodes(codeRows)
      setLedger(ledgerRows)
    } catch (err) {
      setError(friendlyError(err, t('common.error')))
    } finally {
      setLoading(false)
    }
  }, [applySettingsForm, t])

  useEffect(() => {
    void load()
  }, [load])

  const filteredCodes = useMemo(() => {
    const q = codeQuery.trim().toLowerCase()
    return codes.filter((row) => {
      if (codeFilter === 'active' && !row.is_active) return false
      if (codeFilter === 'used' && !row.is_used) return false
      if (!q) return true
      return (
        row.code.toLowerCase().includes(q) ||
        row.issued_for_order_ref.toLowerCase().includes(q) ||
        row.used_by_customer.toLowerCase().includes(q)
      )
    })
  }, [codes, codeFilter, codeQuery])

  const filteredLedger = useMemo(() => {
    const phone = phoneQuery.trim().toLowerCase()
    const order = orderQuery.trim().toLowerCase()
    return ledger.filter((row) => {
      if (ledgerFilter !== 'all' && row.status !== ledgerFilter) return false
      if (phone && !row.customer_phone.toLowerCase().includes(phone)) return false
      if (order && !row.order_ref.toLowerCase().includes(order)) return false
      return true
    })
  }, [ledger, ledgerFilter, orderQuery, phoneQuery])

  const handleSaveSettings = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      const minPoints = parseLydInput(minRedeem)
      const per10 = parseLydInput(pointsPer10)
      const lyd = Number(lydPer100.replace(/[^\d.]/g, ''))

      if (
        minPoints === null ||
        per10 === null ||
        !Number.isFinite(lyd) ||
        lyd < 0
      ) {
        push(t('loyalty.invalidSettings'), 'error')
        return
      }

      setSettingsSaving(true)
      try {
        const saved = await updateLoyaltySettings({
          min_redeem_points: minPoints,
          lyd_per_100_points: lyd,
          points_per_10_lyd: per10,
          is_redemption_enabled: redemptionEnabled,
        })
        applySettingsForm(saved)
        push(t('loyalty.settingsSaved'), 'success')
      } catch (err) {
        push(friendlyError(err, t('common.error')), 'error')
      } finally {
        setSettingsSaving(false)
      }
    },
    [
      applySettingsForm,
      lydPer100,
      minRedeem,
      pointsPer10,
      push,
      redemptionEnabled,
      t,
    ],
  )

  const handleCreateCode = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      const points = Number.parseInt(bonusPoints.replace(/[^\d]/g, ''), 10)
      if (!codeText.trim()) {
        setFormError(t('common.required'))
        return
      }
      if (!Number.isFinite(points) || points < 0) {
        setFormError(t('loyalty.invalidPoints'))
        return
      }

      setSaving(true)
      setFormError(null)
      try {
        await createLoyaltyCode({
          code: codeText,
          bonus_points: points,
          is_single_use: singleUse,
          is_active: active,
        })
        push(t('loyalty.codeSaved'), 'success')
        setFormOpen(false)
        setCodeText('')
        setBonusPoints('50')
        setSingleUse(true)
        setActive(true)
        await load()
      } catch (err) {
        push(friendlyError(err, t('common.error')), 'error')
      } finally {
        setSaving(false)
      }
    },
    [active, bonusPoints, codeText, load, push, singleUse, t],
  )

  const toggleActive = useCallback(
    async (row: LoyaltyCode) => {
      setBusyId(row.id)
      try {
        await updateLoyaltyCode(row.id, { is_active: !row.is_active })
        push(t('loyalty.codeSaved'), 'success')
        await load()
      } catch (err) {
        push(friendlyError(err, t('common.error')), 'error')
      } finally {
        setBusyId(null)
      }
    },
    [load, push, t],
  )

  const handleDeleteCode = useCallback(async () => {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await deleteLoyaltyCode(pendingDelete.id)
      push(t('loyalty.codeDeleted'), 'success')
      setPendingDelete(null)
      await load()
    } catch (err) {
      push(friendlyError(err, t('common.error')), 'error')
    } finally {
      setDeleting(false)
    }
  }, [load, pendingDelete, push, t])

  const setStatus = useCallback(
    async (row: LoyaltyLedgerEntry, status: LoyaltyLedgerStatus) => {
      setBusyId(row.id)
      try {
        await updateLedgerStatus(row.id, status)
        push(
          status === 'approved' ? t('loyalty.approved') : t('loyalty.rejected'),
          'success',
        )
        await load()
      } catch (err) {
        push(friendlyError(err, t('common.error')), 'error')
      } finally {
        setBusyId(null)
      }
    },
    [load, push, t],
  )

  if (loading) return <LoadingBlock label={t('common.loading')} />
  if (error) {
    return (
      <ErrorBlock
        message={error}
        onRetry={() => void load()}
        retryLabel={t('common.retry')}
      />
    )
  }

  return (
    <div className="space-y-6">
      <section className="panel-surface overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-4 sm:px-5">
          <span className="h-8 w-1.5 rounded-full accent-rail" />
          <h2 className="text-base font-extrabold text-obsidian">
            {t('loyalty.settingsTitle')}
          </h2>
        </div>
        <form
          onSubmit={handleSaveSettings}
          className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5"
          noValidate
        >
          <TextField
            label={t('loyalty.minRedeem')}
            value={minRedeem}
            onChange={(e) => setMinRedeem(e.target.value)}
            inputMode="numeric"
            className="tabular-nums"
            dir="ltr"
          />
          <TextField
            label={t('loyalty.lydPer100')}
            value={lydPer100}
            onChange={(e) => setLydPer100(e.target.value)}
            inputMode="decimal"
            className="tabular-nums"
            dir="ltr"
          />
          <TextField
            label={t('loyalty.pointsPer10')}
            value={pointsPer10}
            onChange={(e) => setPointsPer10(e.target.value)}
            inputMode="numeric"
            className="tabular-nums"
            dir="ltr"
          />
          <ToggleField
            label={t('loyalty.redemptionEnabled')}
            checked={redemptionEnabled}
            onChange={setRedemptionEnabled}
          />
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" loading={settingsSaving}>
              {settingsSaving ? t('common.saving') : t('common.save')}
            </Button>
          </div>
          {settings.updated_at ? (
            <p className="sm:col-span-2 text-xs text-muted tabular-nums">
              {new Intl.DateTimeFormat(locale === 'ar' ? 'ar-LY' : 'en-GB', {
                dateStyle: 'medium',
                timeStyle: 'short',
              }).format(new Date(settings.updated_at))}
            </p>
          ) : null}
        </form>
      </section>

      <section className="panel-surface overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-3">
            <span className="h-8 w-1.5 rounded-full accent-rail" />
            <h2 className="text-base font-extrabold text-obsidian">
              {t('loyalty.codesTitle')}
            </h2>
          </div>
          <Button
            onClick={() => {
              setFormOpen((v) => !v)
              setFormError(null)
            }}
          >
            <Plus className="size-4" />
            {t('loyalty.addCode')}
          </Button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          {formOpen ? (
            <form
              onSubmit={handleCreateCode}
              className="grid gap-3 rounded-xl border border-border-subtle bg-surface-muted/50 p-4"
              noValidate
            >
              <TextField
                label={t('loyalty.code')}
                value={codeText}
                onChange={(e) => setCodeText(e.target.value)}
                dir="ltr"
                placeholder="WELCOME50"
              />
              <TextField
                label={t('loyalty.bonusPoints')}
                value={bonusPoints}
                onChange={(e) => setBonusPoints(e.target.value)}
                inputMode="numeric"
                className="tabular-nums"
                dir="ltr"
              />
              <ToggleField
                label={t('loyalty.singleUse')}
                checked={singleUse}
                onChange={setSingleUse}
              />
              <ToggleField
                label={t('loyalty.active')}
                checked={active}
                onChange={setActive}
              />
              {formError ? (
                <p className="text-xs font-medium text-danger" role="alert">
                  {formError}
                </p>
              ) : null}
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={saving}
                  onClick={() => setFormOpen(false)}
                >
                  {t('common.cancel')}
                </Button>
                <Button type="submit" loading={saving}>
                  {t('loyalty.createCode')}
                </Button>
              </div>
            </form>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              value={codeQuery}
              onChange={(e) => setCodeQuery(e.target.value)}
              placeholder={t('common.search')}
              className="min-h-11 w-full rounded-md border border-border-subtle bg-surface-elevated px-3 text-sm focus:border-brand focus:outline-none sm:max-w-xs"
            />
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', 'loyalty.filterAll'],
                  ['active', 'loyalty.filterActive'],
                  ['used', 'loyalty.filterUsed'],
                ] as const
              ).map(([value, key]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCodeFilter(value)}
                  className={`min-h-10 rounded-md px-3 text-xs font-bold transition duration-200 ${
                    codeFilter === value
                      ? 'bg-brand text-canvas'
                      : 'border border-border-subtle bg-surface-elevated text-ink-soft'
                  }`}
                >
                  {t(key)}
                </button>
              ))}
            </div>
          </div>

          {filteredCodes.length === 0 ? (
            <EmptyBlock title={t('loyalty.emptyCodes')} />
          ) : (
            <div className="grid gap-3">
              {filteredCodes.map((row) => (
                <article
                  key={row.id}
                  className="panel-surface panel-surface-interactive overflow-hidden p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        className="truncate text-lg font-extrabold tracking-wide text-obsidian"
                        dir="ltr"
                      >
                        {row.code}
                      </p>
                      <p className="mt-1 text-sm tabular-nums text-ink-soft">
                        {t('loyalty.bonusPoints')}:{' '}
                        <span className="font-bold text-brand">
                          {Math.round(Number(row.bonus_points) || 0)}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <StatusChip
                        tone={row.is_active ? 'success' : 'muted'}
                        label={
                          row.is_active
                            ? t('loyalty.active')
                            : t('loyalty.inactive')
                        }
                      />
                      <StatusChip
                        tone={row.is_used ? 'warn' : 'info'}
                        label={
                          row.is_used ? t('loyalty.used') : t('loyalty.unused')
                        }
                      />
                      <StatusChip
                        tone="info"
                        label={
                          row.is_single_use
                            ? t('loyalty.singleUse')
                            : t('loyalty.reusable')
                        }
                      />
                    </div>
                  </div>

                  <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                    <Meta
                      label={t('loyalty.orderRef')}
                      value={
                        row.issued_for_order_ref?.trim()
                          ? row.issued_for_order_ref
                          : t('loyalty.none')
                      }
                      ltr
                    />
                    <Meta
                      label={t('loyalty.customer')}
                      value={
                        row.used_by_customer?.trim()
                          ? row.used_by_customer
                          : t('loyalty.none')
                      }
                    />
                  </dl>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      disabled={busyId === row.id}
                      onClick={() => void toggleActive(row)}
                    >
                      {row.is_active
                        ? t('loyalty.inactive')
                        : t('loyalty.active')}
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-danger"
                      onClick={() => setPendingDelete(row)}
                    >
                      <Trash2 className="size-4" />
                      {t('common.delete')}
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="panel-surface overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-4 sm:px-5">
          <span className="h-8 w-1.5 rounded-full accent-rail" />
          <h2 className="text-base font-extrabold text-obsidian">
            {t('loyalty.ledgerTitle')}
          </h2>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-charcoal">
                {t('loyalty.searchPhone')}
              </span>
              <input
                value={phoneQuery}
                onChange={(e) => setPhoneQuery(e.target.value)}
                placeholder="091..."
                className="min-h-11 w-full rounded-md border border-border-subtle bg-surface-elevated px-3 text-sm tabular-nums focus:border-brand focus:outline-none"
                dir="ltr"
                inputMode="tel"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold text-charcoal">
                {t('loyalty.searchOrder')}
              </span>
              <input
                value={orderQuery}
                onChange={(e) => setOrderQuery(e.target.value)}
                placeholder="ORD-..."
                className="min-h-11 w-full rounded-md border border-border-subtle bg-surface-elevated px-3 text-sm focus:border-brand focus:outline-none"
                dir="ltr"
              />
            </label>
            <div className="flex flex-wrap content-end gap-2 sm:col-span-2 lg:col-span-1">
              {(
                [
                  ['all', 'loyalty.filterAll'],
                  ['pending', 'loyalty.filterPending'],
                  ['approved', 'loyalty.status.approved'],
                  ['rejected', 'loyalty.status.rejected'],
                ] as const
              ).map(([value, key]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setLedgerFilter(value)}
                  className={`min-h-10 rounded-md px-3 text-xs font-bold transition duration-200 ${
                    ledgerFilter === value
                      ? 'bg-brand text-canvas'
                      : 'border border-border-subtle bg-surface-elevated text-ink-soft'
                  }`}
                >
                  {t(key)}
                </button>
              ))}
            </div>
          </div>

          {filteredLedger.length === 0 ? (
            <EmptyBlock title={t('loyalty.emptyLedger')} />
          ) : (
            <div className="grid gap-3">
              {filteredLedger.map((row) => (
                <article
                  key={row.id}
                  className="panel-surface panel-surface-interactive overflow-hidden p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-base font-extrabold text-obsidian">
                        {row.customer_name || t('loyalty.none')}
                      </p>
                      <p
                        className="mt-1 text-sm tabular-nums text-ink-soft"
                        dir="ltr"
                      >
                        {row.customer_phone || t('loyalty.none')}
                      </p>
                    </div>
                    <StatusChip
                      tone={
                        row.status === 'approved'
                          ? 'success'
                          : row.status === 'rejected'
                            ? 'danger'
                            : 'warn'
                      }
                      label={ledgerStatusLabel(row.status, t)}
                    />
                  </div>

                  <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                    <Meta label={t('loyalty.orderRef')} value={row.order_ref} ltr />
                    <Meta
                      label={t('loyalty.subtotal')}
                      value={formatLyd(
                        Math.round(Number(row.order_subtotal) || 0),
                        locale,
                      )}
                    />
                    <Meta
                      label={t('loyalty.basePoints')}
                      value={String(Math.round(Number(row.base_points) || 0))}
                    />
                    <Meta
                      label={t('loyalty.bonusPoints')}
                      value={String(Math.round(Number(row.bonus_points) || 0))}
                    />
                    <Meta
                      label={t('loyalty.totalPoints')}
                      value={String(
                        Math.round(Number(row.total_points_earned) || 0),
                      )}
                    />
                    <Meta
                      label={t('loyalty.pointsRedeemed')}
                      value={String(
                        Math.round(Number(row.points_redeemed) || 0),
                      )}
                    />
                    <Meta
                      label={t('loyalty.discountAmount')}
                      value={formatLyd(
                        Math.round(Number(row.discount_amount) || 0),
                        locale,
                      )}
                    />
                    <Meta
                      label={t('loyalty.appliedCode')}
                      value={
                        row.applied_code?.trim()
                          ? row.applied_code
                          : t('loyalty.none')
                      }
                      ltr
                    />
                    <Meta
                      label={t('loyalty.issuedNextCode')}
                      value={
                        row.issued_next_code?.trim()
                          ? row.issued_next_code
                          : t('loyalty.none')
                      }
                      ltr
                    />
                  </dl>

                  {row.status === 'pending' ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        disabled={busyId === row.id}
                        onClick={() => void setStatus(row, 'approved')}
                      >
                        <Check className="size-4" />
                        {t('loyalty.approve')}
                      </Button>
                      <Button
                        variant="secondary"
                        disabled={busyId === row.id}
                        onClick={() => void setStatus(row, 'rejected')}
                      >
                        <X className="size-4" />
                        {t('loyalty.reject')}
                      </Button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {pendingDelete ? (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-scrim/45"
            onClick={() => !deleting && setPendingDelete(null)}
          />
          <div className="relative w-full max-w-md rounded-xl border border-border-subtle bg-surface-elevated p-5 shadow-panel">
            <p className="text-base font-extrabold text-obsidian">
              {t('common.confirmDelete')}
            </p>
            <p
              className="mt-2 text-sm font-bold tracking-wide text-ink-soft"
              dir="ltr"
            >
              {pendingDelete.code}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button
                variant="secondary"
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="danger"
                loading={deleting}
                onClick={() => void handleDeleteCode()}
              >
                {t('common.yesDelete')}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function Meta({
  label,
  value,
  ltr = false,
}: {
  label: string
  value: string
  ltr?: boolean
}) {
  return (
    <div className="rounded-lg border border-border-subtle bg-surface-muted/40 px-3 py-2">
      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
        {label}
      </dt>
      <dd
        className="mt-1 break-words font-semibold text-charcoal tabular-nums"
        dir={ltr ? 'ltr' : undefined}
      >
        {value}
      </dd>
    </div>
  )
}

function ledgerStatusLabel(
  status: LoyaltyLedgerStatus,
  t: (
    key:
      | 'loyalty.status.pending'
      | 'loyalty.status.approved'
      | 'loyalty.status.rejected',
  ) => string,
) {
  if (status === 'approved') return t('loyalty.status.approved')
  if (status === 'rejected') return t('loyalty.status.rejected')
  return t('loyalty.status.pending')
}

function StatusChip({
  label,
  tone,
}: {
  label: string
  tone: 'success' | 'danger' | 'warn' | 'info' | 'muted'
}) {
  const tones = {
    success: 'bg-[#edf8f1] text-success',
    danger: 'bg-[#fdeeee] text-danger',
    warn: 'bg-[#fff7e6] text-[#9a6700]',
    info: 'bg-brand/10 text-brand',
    muted: 'bg-surface-silver text-ink-soft',
  } as const

  return (
    <span
      className={`inline-flex rounded-md px-2 py-1 text-[11px] font-bold ${tones[tone]}`}
    >
      {label}
    </span>
  )
}
