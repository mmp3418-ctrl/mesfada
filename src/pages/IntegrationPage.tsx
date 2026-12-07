import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Copy,
  Download,
  KeyRound,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { SelectField, TextField } from '@/components/ui/Field'
import { EmptyBlock, LoadingBlock } from '@/components/ui/StateBlock'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import { fetchFullStoreIntegrationData } from '@/services/integrationDataService'
import {
  buildCurlExample,
  buildFetchExample,
  createIntegrationKey,
  deleteIntegrationKey,
  getProductsEndpointUrl,
  listIntegrationKeys,
  setIntegrationKeyActive,
} from '@/services/integrationKeyService'
import type {
  FullStoreIntegrationData,
  IntegrationKey,
  IntegrationScope,
} from '@/types/integration'
import { copyText } from '@/utils/clipboard'
import { downloadJsonFile } from '@/utils/productExport'

export function IntegrationPage() {
  const { locale, t } = useLanguage()
  const { push } = useToast()

  const [keys, setKeys] = useState<IntegrationKey[]>([])
  const [loadingKeys, setLoadingKeys] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [name, setName] = useState('')
  const [scope, setScope] = useState<IntegrationScope>('products:read')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<IntegrationKey | null>(null)

  const [selectedKeyId, setSelectedKeyId] = useState('')
  const [testing, setTesting] = useState(false)
  const [feedData, setFeedData] = useState<FullStoreIntegrationData | null>(null)
  const [feedError, setFeedError] = useState<string | null>(null)

  const endpoint = useMemo(() => getProductsEndpointUrl(), [])

  const activeKeys = useMemo(
    () => keys.filter((row) => row.is_active),
    [keys],
  )

  const selectedKey = useMemo(
    () => keys.find((row) => row.id === selectedKeyId) ?? null,
    [keys, selectedKeyId],
  )

  const feedJson = useMemo(
    () => (feedData ? JSON.stringify(feedData, null, 2) : ''),
    [feedData],
  )

  const curlExample = useMemo(
    () =>
      selectedKey
        ? buildCurlExample(selectedKey.key_value)
        : buildCurlExample('msf_live_YOUR_KEY'),
    [selectedKey],
  )

  const fetchExample = useMemo(
    () =>
      selectedKey
        ? buildFetchExample(selectedKey.key_value)
        : buildFetchExample('msf_live_YOUR_KEY'),
    [selectedKey],
  )

  const formatDate = useCallback(
    (iso: string | null | undefined) => {
      if (!iso) return t('integration.neverUsed')
      try {
        return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-LY' : 'en-GB', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(iso))
      } catch {
        return iso
      }
    },
    [locale, t],
  )

  const refreshKeys = useCallback(async () => {
    setLoadingKeys(true)
    try {
      const rows = await listIntegrationKeys()
      setKeys(rows)
      setSelectedKeyId((prev) => {
        if (prev && rows.some((row) => row.id === prev)) return prev
        const firstActive = rows.find((row) => row.is_active)
        return firstActive?.id ?? rows[0]?.id ?? ''
      })
    } catch {
      setKeys([])
      push(t('common.error'), 'error')
    } finally {
      setLoadingKeys(false)
    }
  }, [push, t])

  useEffect(() => {
    void refreshKeys()
  }, [refreshKeys])

  const handleCopy = useCallback(
    async (value: string) => {
      try {
        const ok = await copyText(value)
        if (ok) push(t('integration.copied'), 'success')
        else push(t('integration.copyFailed'), 'error')
      } catch {
        push(t('integration.copyFailed'), 'error')
      }
    },
    [push, t],
  )

  const handleCreate = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (!name.trim()) {
        setFormError(t('common.required'))
        return
      }
      setSaving(true)
      setFormError(null)
      try {
        const created = await createIntegrationKey({ name, scope })
        push(t('integration.saved'), 'success')
        setName('')
        setScope('products:read')
        setFormOpen(false)
        setSelectedKeyId(created.id)
        await refreshKeys()
      } catch {
        push(t('common.error'), 'error')
      } finally {
        setSaving(false)
      }
    },
    [name, scope, push, t, refreshKeys],
  )

  const toggleStatus = useCallback(
    async (row: IntegrationKey) => {
      try {
        await setIntegrationKeyActive(row.id, !row.is_active)
        push(t('integration.updated'), 'success')
        await refreshKeys()
      } catch {
        push(t('common.error'), 'error')
      }
    },
    [push, t, refreshKeys],
  )

  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) return
    try {
      await deleteIntegrationKey(pendingDelete.id)
      push(t('integration.deleted'), 'success')
      if (selectedKeyId === pendingDelete.id) {
        setSelectedKeyId('')
        setFeedData(null)
      }
      setPendingDelete(null)
      await refreshKeys()
    } catch {
      push(t('common.error'), 'error')
    }
  }, [pendingDelete, selectedKeyId, push, t, refreshKeys])

  const handleTestFetch = useCallback(async () => {
    if (!selectedKey) {
      push(t('integration.noActiveKey'), 'error')
      return
    }
    setTesting(true)
    setFeedError(null)
    try {
      const data = await fetchFullStoreIntegrationData(selectedKey.key_value, {
        includeLoyalty: selectedKey.scope === 'full:read',
      })
      setFeedData(data)
      push(t('integration.testOk'), 'success')
      await refreshKeys()
    } catch (err) {
      setFeedData(null)
      const message =
        err instanceof Error ? err.message : t('integration.testFail')
      setFeedError(message)
      push(t('integration.testFail'), 'error')
    } finally {
      setTesting(false)
    }
  }, [selectedKey, push, t, refreshKeys])

  const handleDownloadJson = useCallback(() => {
    if (!feedData) return
    try {
      downloadJsonFile(feedData, `almasfah-integration-${Date.now()}.json`)
      push(t('integration.downloaded'), 'success')
    } catch {
      push(t('common.error'), 'error')
    }
  }, [feedData, push, t])

  return (
    <div className="space-y-6 overflow-x-hidden">
      <section className="panel-surface overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="h-8 w-1.5 shrink-0 rounded-full accent-rail" />
            <h2 className="truncate text-base font-extrabold text-obsidian">
              {t('integration.keysTitle')}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => void refreshKeys()}
              disabled={loadingKeys}
            >
              <RefreshCw className={`size-4 ${loadingKeys ? 'animate-spin' : ''}`} />
              {t('common.refresh')}
            </Button>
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
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <p className="rounded-lg border border-brand/20 bg-brand/5 px-4 py-3 text-sm text-ink-soft">
            {t('integration.secretHint')}
          </p>

          {formOpen ? (
            <form
              onSubmit={(e) => void handleCreate(e)}
              className="grid gap-3 rounded-xl border border-border-subtle bg-surface-muted/50 p-4"
              noValidate
            >
              <TextField
                label={t('integration.label')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('integration.labelPlaceholder')}
              />
              <SelectField
                label={t('integration.scope')}
                value={scope}
                onChange={(e) => setScope(e.target.value as IntegrationScope)}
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

          {loadingKeys ? (
            <LoadingBlock label={t('common.loading')} />
          ) : keys.length === 0 ? (
            <EmptyBlock title={t('integration.empty')} />
          ) : (
            <div className="grid gap-3">
              {keys.map((row) => (
                <article
                  key={row.id}
                  className={`panel-surface panel-surface-interactive overflow-hidden p-4 ${
                    selectedKeyId === row.id ? 'ring-2 ring-brand/40' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <KeyRound className="size-4 shrink-0 text-brand" />
                        <p className="truncate text-base font-extrabold text-obsidian">
                          {row.name}
                        </p>
                      </div>
                      <p
                        className="mt-2 break-all rounded-md bg-surface-muted px-2 py-1.5 font-mono text-xs text-charcoal"
                        dir="ltr"
                      >
                        {row.key_value}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 rounded-md px-2 py-1 text-[11px] font-bold ${
                        row.is_active
                          ? 'bg-[#edf8f1] text-success'
                          : 'bg-surface-silver text-ink-soft'
                      }`}
                    >
                      {row.is_active
                        ? t('integration.active')
                        : t('integration.revoked')}
                    </span>
                  </div>

                  <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                    <div className="rounded-lg border border-border-subtle bg-surface-muted/40 px-3 py-2">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                        {t('integration.scope')}
                      </dt>
                      <dd className="mt-1 font-semibold text-charcoal">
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
                        {formatDate(row.created_at)}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-border-subtle bg-surface-muted/40 px-3 py-2">
                      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                        {t('integration.lastUsed')}
                      </dt>
                      <dd className="mt-1 font-semibold tabular-nums text-charcoal">
                        {formatDate(row.last_used_at)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSelectedKeyId(row.id)
                      }}
                    >
                      {t('integration.selectKey')}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => void handleCopy(row.key_value)}
                    >
                      <Copy className="size-4" />
                      {t('integration.copyKey')}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => void toggleStatus(row)}
                    >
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
          <span className="h-8 w-1.5 shrink-0 rounded-full accent-rail" />
          <h2 className="text-base font-extrabold text-obsidian">
            {t('integration.feedTitle')}
          </h2>
        </div>
        <div className="space-y-4 p-4 sm:p-5">
          {activeKeys.length === 0 ? (
            <EmptyBlock title={t('integration.noActiveKey')} />
          ) : (
            <>
              <SelectField
                label={t('integration.selectKey')}
                value={selectedKeyId}
                onChange={(e) => {
                  setSelectedKeyId(e.target.value)
                  setFeedData(null)
                  setFeedError(null)
                }}
                options={keys.map((row) => ({
                  value: row.id,
                  label: `${row.name}${row.is_active ? '' : ` (${t('integration.revoked')})`}`,
                }))}
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => void handleTestFetch()}
                  loading={testing}
                  disabled={!selectedKey || testing}
                >
                  {testing ? t('integration.testing') : t('integration.testFetch')}
                </Button>
                {feedData ? (
                  <>
                    <Button
                      variant="secondary"
                      onClick={() => void handleCopy(feedJson)}
                    >
                      <Copy className="size-4" />
                      {t('integration.copyJson')}
                    </Button>
                    <Button variant="secondary" onClick={handleDownloadJson}>
                      <Download className="size-4" />
                      {t('integration.downloadJson')}
                    </Button>
                  </>
                ) : null}
              </div>

              {feedError ? (
                <p className="rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
                  {feedError}
                </p>
              ) : null}

              {feedData ? (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <SummaryCard
                    label={t('integration.summaryProducts')}
                    value={feedData.summary.total_products}
                  />
                  <SummaryCard
                    label={t('integration.summaryActive')}
                    value={feedData.summary.active_products}
                  />
                  <SummaryCard
                    label={t('integration.summaryOut')}
                    value={feedData.summary.out_of_stock_count}
                  />
                  <SummaryCard
                    label={t('integration.summaryCategories')}
                    value={feedData.summary.categories_count}
                  />
                </div>
              ) : null}

              {feedJson ? (
                <div>
                  <p className="mb-2 text-sm font-semibold text-charcoal">
                    {t('integration.sample')}
                  </p>
                  <pre
                    className="max-h-80 overflow-auto rounded-xl border border-border-subtle bg-surface-muted p-3 text-xs leading-relaxed text-charcoal"
                    dir="ltr"
                  >
                    {feedJson}
                  </pre>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      <section className="panel-surface overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-4 sm:px-5">
          <span className="h-8 w-1.5 shrink-0 rounded-full accent-rail" />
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
            value="x-api-key: msf_live_YOUR_KEY"
            onCopy={() => void handleCopy('x-api-key')}
            copyLabel={t('integration.copyKey')}
          />
          <DocBlock
            label={t('integration.curlExample')}
            value={curlExample}
            onCopy={() => void handleCopy(curlExample)}
            copyLabel={t('integration.copyCurl')}
            multiline
          />
          <DocBlock
            label={t('integration.fetchExample')}
            value={fetchExample}
            onCopy={() => void handleCopy(fetchExample)}
            copyLabel={t('integration.copyFetch')}
            multiline
          />
        </div>
      </section>

      {pendingDelete ? (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-scrim/45"
            onClick={() => setPendingDelete(null)}
            aria-label={t('common.cancel')}
          />
          <div className="relative w-full max-w-md rounded-xl border border-border-subtle bg-surface-elevated p-5 shadow-panel">
            <p className="text-base font-extrabold text-obsidian">
              {t('common.confirmDelete')}
            </p>
            <p className="mt-2 text-sm text-ink-soft">{pendingDelete.name}</p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setPendingDelete(null)}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="danger"
                onClick={() => void confirmDelete()}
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

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface-muted/40 px-3 py-3">
      <p className="text-[11px] font-bold text-muted">{label}</p>
      <p className="mt-1 text-xl font-extrabold tabular-nums text-obsidian">
        {value}
      </p>
    </div>
  )
}

function DocBlock({
  label,
  value,
  onCopy,
  copyLabel,
  multiline = false,
}: {
  label: string
  value: string
  onCopy: () => void
  copyLabel: string
  multiline?: boolean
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
      {multiline ? (
        <pre
          className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-md bg-canvas px-3 py-2 font-mono text-xs text-charcoal"
          dir="ltr"
        >
          {value}
        </pre>
      ) : (
        <code
          className="block break-all rounded-md bg-canvas px-3 py-2 font-mono text-xs text-charcoal"
          dir="ltr"
        >
          {value}
        </code>
      )}
    </div>
  )
}
