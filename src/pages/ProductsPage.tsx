import { useCallback, useEffect, useMemo, useState } from 'react'
import { FileDown, FileSpreadsheet, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { ProductFormModal } from '@/components/products/ProductFormModal'
import { Button } from '@/components/ui/Button'
import { EmptyBlock, ErrorBlock, LoadingBlock } from '@/components/ui/StateBlock'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import {
  createProduct,
  deleteProduct,
  listProducts,
  updateProduct,
} from '@/services/productService'
import type {
  Product,
  ProductCategory,
  ProductInsert,
  VehicleType,
} from '@/types/database'
import { friendlyError } from '@/utils/errors'
import { formatLyd, parseLydInput } from '@/utils/money'
import {
  exportProductsToExcel,
  exportProductsToPdf,
} from '@/utils/productExport'

export function ProductsPage() {
  const { locale, t } = useLanguage()
  const { push } = useToast()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<ProductCategory | 'all'>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({})
  const [priceSaving, setPriceSaving] = useState<string | null>(null)
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const rows = await listProducts()
      setProducts(rows)
      const drafts: Record<string, string> = {}
      for (const row of rows) {
        drafts[row.id] = String(Math.round(Number(row.price_lyd) || 0))
      }
      setPriceDrafts(drafts)
    } catch (err) {
      setError(friendlyError(err, t('common.error')))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false
      if (!q) return true
      return (
        p.name_ar.toLowerCase().includes(q) ||
        p.name_en.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      )
    })
  }, [products, query, category])

  const exportSource = useMemo(
    () => (filtered.length > 0 ? filtered : products),
    [filtered, products],
  )

  const handleExportExcel = useCallback(async () => {
    if (exportSource.length === 0) {
      push(t('products.exportEmpty'), 'error')
      return
    }
    setExporting('excel')
    try {
      await exportProductsToExcel(exportSource, locale)
      push(t('products.exportDone'), 'success')
    } catch (err) {
      push(friendlyError(err, t('common.error')), 'error')
    } finally {
      setExporting(null)
    }
  }, [exportSource, locale, push, t])

  const handleExportPdf = useCallback(async () => {
    if (exportSource.length === 0) {
      push(t('products.exportEmpty'), 'error')
      return
    }
    setExporting('pdf')
    try {
      await exportProductsToPdf(exportSource, locale)
      push(t('products.exportDone'), 'success')
    } catch (err) {
      push(friendlyError(err, t('common.error')), 'error')
    } finally {
      setExporting(null)
    }
  }, [exportSource, locale, push, t])

  async function handleSave(payload: ProductInsert, id?: string) {
    try {
      if (id) {
        await updateProduct(id, payload)
      } else {
        await createProduct(payload)
      }
      push(t('products.saved'), 'success')
      await load()
    } catch (err) {
      push(friendlyError(err, t('common.error')), 'error')
      throw err
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await deleteProduct(pendingDelete.id)
      push(t('products.deleted'), 'success')
      setPendingDelete(null)
      await load()
    } catch (err) {
      push(friendlyError(err, t('common.error')), 'error')
    } finally {
      setDeleting(false)
    }
  }

  async function saveQuickPrice(product: Product) {
    const parsed = parseLydInput(priceDrafts[product.id] ?? '')
    if (parsed === null) {
      push(t('products.invalidPrice'), 'error')
      return
    }
    if (parsed === Math.round(Number(product.price_lyd) || 0)) return
    setPriceSaving(product.id)
    try {
      await updateProduct(product.id, { price_lyd: parsed })
      push(t('products.saved'), 'success')
      await load()
    } catch (err) {
      push(friendlyError(err, t('common.error')), 'error')
    } finally {
      setPriceSaving(null)
    }
  }

  if (loading) return <LoadingBlock label={t('common.loading')} />
  if (error)
    return (
      <ErrorBlock message={error} onRetry={() => void load()} retryLabel={t('common.retry')} />
    )

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('common.search')}
            className="w-full rounded-md border border-border-subtle bg-canvas py-2.5 pe-3 ps-10 text-sm focus:border-brand focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as ProductCategory | 'all')
            }
            className="min-h-11 rounded-md border border-border-subtle bg-canvas px-3 text-sm font-semibold"
          >
            <option value="all">{t('products.filterAll')}</option>
            <option value="oils">{t('products.category.oils')}</option>
            <option value="filters">{t('products.category.filters')}</option>
            <option value="fluids">{t('products.category.fluids')}</option>
            <option value="services">{t('products.category.services')}</option>
          </select>
          <Button
            variant="secondary"
            disabled={exporting !== null}
            loading={exporting === 'excel'}
            onClick={() => void handleExportExcel()}
          >
            <FileSpreadsheet className="size-4" />
            {exporting === 'excel'
              ? t('products.exporting')
              : t('products.exportExcel')}
          </Button>
          <Button
            variant="secondary"
            disabled={exporting !== null}
            loading={exporting === 'pdf'}
            onClick={() => void handleExportPdf()}
          >
            <FileDown className="size-4" />
            {exporting === 'pdf'
              ? t('products.exporting')
              : t('products.exportPdf')}
          </Button>
          <Button
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
          >
            <Plus className="size-4" />
            {t('products.add')}
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyBlock
          title={products.length === 0 ? t('products.empty') : t('common.empty')}
          action={
            products.length === 0 ? (
              <Button
                onClick={() => {
                  setEditing(null)
                  setModalOpen(true)
                }}
              >
                <Plus className="size-4" />
                {t('products.add')}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="panel-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-obsidian text-canvas">
                <tr>
                  <th className="px-4 py-3 text-start font-bold">
                    {t('products.name')}
                  </th>
                  <th className="px-4 py-3 text-start font-bold">{t('products.brand')}</th>
                  <th className="px-4 py-3 text-start font-bold">{t('products.category')}</th>
                  <th className="px-4 py-3 text-start font-bold">{t('products.price')}</th>
                  <th className="px-4 py-3 text-start font-bold">{t('products.inStock')}</th>
                  <th className="px-4 py-3 text-start font-bold">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr
                    key={product.id}
                    className="border-t border-border-subtle align-middle hover:bg-surface-muted/60"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="size-12 shrink-0 overflow-hidden rounded-md border border-border-subtle bg-surface-silver">
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt=""
                              className="size-full object-cover"
                            />
                          ) : (
                            <div className="flex size-full items-center justify-center text-[10px] font-bold text-muted">
                              N/A
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-charcoal">
                            {locale === 'ar' ? product.name_ar : product.name_en}
                          </p>
                          <p className="truncate text-xs text-muted dir-ltr">
                            {product.sku}
                          </p>
                          {product.is_featured ? (
                            <span className="mt-1 inline-flex rounded bg-precision/30 px-1.5 py-0.5 text-[10px] font-bold text-obsidian">
                              {t('products.featured')}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">{product.brand}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-surface-silver px-2 py-1 text-xs font-bold">
                        {categoryLabel(product.category, t)}
                      </span>
                      <span className="ms-1 text-xs text-muted">
                        · {vehicleLabel(product.vehicle_type, t)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex min-w-[9rem] items-center gap-2">
                        <input
                          aria-label={t('products.quickPrice')}
                          value={priceDrafts[product.id] ?? ''}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          onBlur={() => void saveQuickPrice(product)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              void saveQuickPrice(product)
                            }
                          }}
                          className="w-24 rounded-md border border-border-subtle bg-canvas px-2 py-1.5 text-sm tabular-nums focus:border-brand focus:outline-none"
                          dir="ltr"
                          inputMode="numeric"
                          disabled={priceSaving === product.id}
                        />
                        <span className="text-xs text-muted tabular-nums">
                          {formatLyd(Number(product.price_lyd) || 0, locale)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md px-2 py-1 text-xs font-bold ${
                          product.in_stock
                            ? 'bg-[#edf8f1] text-success'
                            : 'bg-[#fdeeee] text-danger'
                        }`}
                      >
                        {product.in_stock
                          ? t('overview.inStock')
                          : t('overview.outStock')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="rounded-md p-2 text-charcoal hover:bg-surface-silver"
                          aria-label={t('common.edit')}
                          onClick={() => {
                            setEditing(product)
                            setModalOpen(true)
                          }}
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          className="rounded-md p-2 text-danger hover:bg-[#fdeeee]"
                          aria-label={t('common.delete')}
                          onClick={() => setPendingDelete(product)}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ProductFormModal
        open={modalOpen}
        product={editing}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        onSubmit={handleSave}
      />

      {pendingDelete ? (
        <div className="fixed inset-0 z-[75] flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-scrim/45"
            onClick={() => !deleting && setPendingDelete(null)}
          />
          <div className="relative w-full max-w-md rounded-xl border border-border-subtle bg-canvas p-5 shadow-panel">
            <p className="text-base font-extrabold text-obsidian">
              {t('common.confirmDelete')}
            </p>
            <p className="mt-2 text-sm text-ink-soft">
              {locale === 'ar'
                ? pendingDelete.name_ar
                : pendingDelete.name_en}
            </p>
            <div className="mt-5 flex justify-end gap-2">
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
                onClick={() => void handleDelete()}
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

function vehicleLabel(
  value: VehicleType,
  t: (key: 'products.vehicle.cars' | 'products.vehicle.trucks' | 'products.vehicle.both') => string,
) {
  if (value === 'cars') return t('products.vehicle.cars')
  if (value === 'trucks') return t('products.vehicle.trucks')
  return t('products.vehicle.both')
}

function categoryLabel(
  value: ProductCategory,
  t: (
    key:
      | 'products.category.oils'
      | 'products.category.filters'
      | 'products.category.fluids'
      | 'products.category.services',
  ) => string,
) {
  if (value === 'oils') return t('products.category.oils')
  if (value === 'filters') return t('products.category.filters')
  if (value === 'fluids') return t('products.category.fluids')
  return t('products.category.services')
}
