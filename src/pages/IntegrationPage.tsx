import { useCallback, useMemo, useState } from 'react'
import { Copy, KeyRound, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { SelectField, TextField } from '@/components/ui/Field'
import { EmptyBlock } from '@/components/ui/StateBlock'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import {
  SAMPLE_PRODUCTS_RESPONSE,
  createIntegrationKey,
  deleteIntegrationKey,
  getProductsEndpointUrl,
  listIntegrationKeys,
  markIntegrationKeyCopied,
  setIntegrationKeyStatus,
} from '@/services/integrationKeyService'
import type { IntegrationKey, IntegrationScope } from '@/types/integration'
import { copyText } from '@/utils/clipboard'

export function IntegrationPage() {
  const { locale, t } = useLanguage()
  const { push } = useToast()
  const [version, setVersion] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [label, setLabel] = useState('')
  const [scope, setScope] = useState<IntegrationScope>('products:read')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<IntegrationKey | null>(null)

  const keys = useMemo(() => {
    void version
    return listIntegrationKeys()
  }, [version])

  const endpoint = useMemo(() => getProductsEndpointUrl(), [])
  const sampleJson = useMemo(
    () => JSON.stringify(SAMPLE_PRODUCTS_RESPONSE, null, 2),
    [],
  )

  const refresh = useCallback(() => {
    setVersion((v) => v + 1)
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!label.trim()) {
      setFormError(t('common.required'))
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      createIntegrationKey({ label, scope })
      push(t('integration.saved'), 'success')
      setLabel('')
      setScope('products:read')
      setFormOpen(false)
      refresh()
    } catch {
      push(t('common.error'), 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleCopy(value: string, keyId?: string) {
    const ok = await copyText(value)
    if (ok) {
      if (keyId) markIntegrationKeyCopied(keyId)
      push(t('integration.copied'), 'success')
      refresh()
    } else {
      push(t('integration.copyFailed'), 'error')
    }
  }

  function toggleStatus(row: IntegrationKey) {
    setIntegrationKeyStatus(
      row.id,
      row.status === 'active' ? 'revoked' : 'active',
    )
    push(t('integration.updated'), 'success')
    refresh()
  }

  function confirmDelete() {
    if (!pendingDelete) return
    deleteIntegrationKey(pendingDelete.id)
    push(t('integration.deleted'), 'success')
    setPendingDelete(null)
    refresh()
  }

  return (
    <div className="space-y-6">
      <section className="panel-surface overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-3">
            <span className="h-8 w-1.5 rounded-full accent-rail" />
            <h2 className="text-base font-extrabold text-obsidian">
              {t('integration.keysTitle')}
            </h2>
          </div>
          <Button
            onClick={() => {
              setFormOpen((v) => !v)
              setFormError(null)
            }}
          >
            <Plus className="size-4" />
            {t('integration.add')}
          </Button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <p className="rounded-lg border border-brand/20 bg-brand/5 px-4 py-3 text-sm text-ink-soft">
            {t('integration.secretHint')}
          </p>

          {formOpen ? (
            <form
              onSubmit={handleCreate}
              className="grid gap-3 rounded-xl border border-border-subtle bg-surface-muted/50 p-4"
              noValidate
            >
              <TextField
                label={t('integration.label')}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={t('integration.labelPlaceholder')}
              />
              <SelectField
                label={t('integration.scope')}
                value={scope}
                onChange={(e) =>
                  setScope(e.target.value as IntegrationScope)
                }
                options={[
                  {
                    value: 'products:read',
                    label: t('integration.scope.products'),
                  },
                  {
                    value: 'full:read',
                    label: t('integration.scope.full'),
                  },
                ]}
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
                  {t('integration.create')}
                </Button>
              </div>
            </form>
          ) : null}

          {keys.length === 0 ? (
            <EmptyBlock title={t('integration.empty')} />
          ) : (
            <div className="grid gap-3">
              {keys.map((row) => (
                <article
                  key={row.id}
                  className="panel-surface panel-surface-interactive overflow-hidden p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <KeyRound className="size-4 shrink-0 text-brand" />
                        <p className="truncate text-base font-extrabold text-obsidian">
                          {row.label}
                        </p>
                      </div>
                      <p className="mt-2 break-all rounded-md bg-surface-muted px-2 py-1.5 font-mono text-xs text-charcoal" dir="ltr">
                        {row.key}
                      </p>
                    </div>
                    <span
                      className={`inline-flex rounded-md px-2 py-1 text-[11px] font-bold ${
                        row.status === 'active'
                          ? 'bg-[#edf8f1] text-success'
                          : 'bg-surface-silver text-ink-soft'
                      }`}
                    >
                      {row.status === 'active'
                        ? t('integration.active')
                        : t('integration.revoked')}
                    </span>
                  </div>

                  <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                    <div className="rounded-lg border border-border-subtle bg-surface-muted/40 px-3 py-2">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                        {t('integration.scope')}
                      </dt>
                      <dd className="mt-1 font-semibold text-charcoal" dir="ltr">
                        {row.scope === 'products:read'
                          ? t('integration.scope.products')
                          : t('integration.scope.full')}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-border-subtle bg-surface-muted/40 px-3 py-2">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                        {t('integration.createdAt')}
                      </dt>
                      <dd className="mt-1 font-semibold tabular-nums text-charcoal">
                        {new Intl.DateTimeFormat(
                          locale === 'ar' ? 'ar-LY' : 'en-GB',
                          { dateStyle: 'medium', timeStyle: 'short' },
                        ).format(new Date(row.createdAt))}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => void handleCopy(row.key, row.id)}
                    >
                      <Copy className="size-4" />
                      {t('integration.copyKey')}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => void handleCopy(endpoint)}
                    >
                      <Copy className="size-4" />
                      {t('integration.copyEndpoint')}
                    </Button>
                    <Button variant="ghost" onClick={() => toggleStatus(row)}>
                      {t('integration.toggle')}
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-danger"
                      onClick={() => setPendingDelete(row)}
                    >
                      <Trash2 className="size-4" />
                      {t('integration.delete')}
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
            {t('integration.docsTitle')}
          </h2>
        </div>
        <div className="space-y-4 p-4 sm:p-5">
          <DocBlock
            label={t('integration.endpoint')}
            value={endpoint}
            onCopy={() => void handleCopy(endpoint)}
            copyLabel={t('integration.copyEndpoint')}
          />
          <DocBlock
            label={t('integration.header')}
            value="x-api-key: YOUR_KEY_HERE"
            onCopy={() => void handleCopy('x-api-key')}
            copyLabel={t('integration.copyKey')}
          />
          <div>
            <p className="mb-2 text-sm font-semibold text-charcoal">
              {t('integration.sample')}
            </p>
            <pre
              className="max-h-72 overflow-auto rounded-xl border border-border-subtle bg-surface-muted p-3 text-xs leading-relaxed text-charcoal"
              dir="ltr"
            >
              {sampleJson}
            </pre>
          </div>
        </div>
      </section>

      {pendingDelete ? (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-scrim/45"
            onClick={() => setPendingDelete(null)}
          />
          <div className="relative w-full max-w-md rounded-xl border border-border-subtle bg-surface-elevated p-5 shadow-panel">
            <p className="text-base font-extrabold text-obsidian">
              {t('common.confirmDelete')}
            </p>
            <p className="mt-2 text-sm text-ink-soft">{pendingDelete.label}</p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => setPendingDelete(null)}>
                {t('common.cancel')}
              </Button>
              <Button variant="danger" onClick={confirmDelete}>
                {t('common.yesDelete')}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function DocBlock({
  label,
  value,
  onCopy,
  copyLabel,
}: {
  label: string
  value: string
  onCopy: () => void
  copyLabel: string
}) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface-muted/40 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-charcoal">{label}</p>
        <Button variant="secondary" onClick={onCopy}>
          <Copy className="size-4" />
          {copyLabel}
        </Button>
      </div>
      <code
        className="block break-all rounded-md bg-canvas px-3 py-2 font-mono text-xs text-charcoal"
        dir="ltr"
      >
        {value}
      </code>
    </div>
  )
}
