import { useEffect, useId, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
  SelectField,
  TextAreaField,
  TextField,
  ToggleField,
} from '@/components/ui/Field'
import { useLanguage } from '@/context/LanguageContext'
import { uploadProductImage } from '@/services/productService'
import type {
  Product,
  ProductCategory,
  ProductInsert,
  VehicleType,
} from '@/types/database'
import { parseLydInput } from '@/utils/money'

interface ProductFormModalProps {
  open: boolean
  product: Product | null
  onClose: () => void
  onSubmit: (payload: ProductInsert, id?: string) => Promise<void>
}

interface FormState {
  name_ar: string
  name_en: string
  description_ar: string
  description_en: string
  brand: string
  sku: string
  viscosity_or_grade: string
  volume: string
  standard_rating: string
  vehicle_type: VehicleType
  category: ProductCategory
  price_lyd: string
  image_url: string
  is_featured: boolean
  in_stock: boolean
  sort_order: string
}

const emptyForm: FormState = {
  name_ar: '',
  name_en: '',
  description_ar: '',
  description_en: '',
  brand: '',
  sku: '',
  viscosity_or_grade: '',
  volume: '',
  standard_rating: '',
  vehicle_type: 'cars',
  category: 'oils',
  price_lyd: '0',
  image_url: '',
  is_featured: false,
  in_stock: true,
  sort_order: '0',
}

function fromProduct(product: Product): FormState {
  return {
    name_ar: product.name_ar,
    name_en: product.name_en,
    description_ar: product.description_ar ?? '',
    description_en: product.description_en ?? '',
    brand: product.brand ?? '',
    sku: product.sku ?? '',
    viscosity_or_grade: product.viscosity_or_grade ?? '',
    volume: product.volume ?? '',
    standard_rating: product.standard_rating ?? '',
    vehicle_type: product.vehicle_type,
    category: product.category,
    price_lyd: String(Math.round(Number(product.price_lyd) || 0)),
    image_url: product.image_url ?? '',
    is_featured: product.is_featured,
    in_stock: product.in_stock,
    sort_order: String(product.sort_order ?? 0),
  }
}

export function ProductFormModal({
  open,
  product,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const { t } = useLanguage()
  const titleId = useId()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>(
    {},
  )
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setForm(product ? fromProduct(product) : emptyForm)
    setErrors({})
    setUploadError(null)
    setSaving(false)
  }, [open, product])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose, saving])

  if (!open) return null

  const set =
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => ({ ...prev, [key]: value }))

  async function handleUpload(file: File | undefined) {
    if (!file) return
    setUploading(true)
    setUploadError(null)
    try {
      const url = await uploadProductImage(file)
      set('image_url', url)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t('common.error'))
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const nextErrors: Partial<Record<keyof FormState, string>> = {}
    if (!form.name_ar.trim()) nextErrors.name_ar = t('common.required')
    if (!form.name_en.trim()) nextErrors.name_en = t('common.required')
    if (!form.brand.trim()) nextErrors.brand = t('common.required')
    if (!form.sku.trim()) nextErrors.sku = t('common.required')

    const price = parseLydInput(form.price_lyd)
    if (price === null) nextErrors.price_lyd = t('products.invalidPrice')

    const sort = Number.parseInt(form.sort_order || '0', 10)
    if (!Number.isFinite(sort)) nextErrors.sort_order = t('common.required')

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0 || price === null) return

    const payload: ProductInsert = {
      name_ar: form.name_ar.trim(),
      name_en: form.name_en.trim(),
      description_ar: form.description_ar.trim(),
      description_en: form.description_en.trim(),
      brand: form.brand.trim(),
      sku: form.sku.trim(),
      viscosity_or_grade: form.viscosity_or_grade.trim() || null,
      volume: form.volume.trim() || null,
      standard_rating: form.standard_rating.trim() || null,
      vehicle_type: form.vehicle_type,
      category: form.category,
      price_lyd: price,
      image_url: form.image_url.trim() || null,
      is_featured: form.is_featured,
      in_stock: form.in_stock,
      sort_order: sort,
    }

    setSaving(true)
    try {
      await onSubmit(payload, product?.id)
      onClose()
    } catch {
      /* parent shows toast */
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
      <button
        type="button"
        className="absolute inset-0 bg-obsidian/45"
        aria-label={t('common.cancel')}
        onClick={() => !saving && onClose()}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-border-subtle bg-canvas shadow-panel sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-4">
          <h2 id={titleId} className="text-lg font-extrabold text-obsidian">
            {product ? t('products.edit') : t('products.add')}
          </h2>
          <button
            type="button"
            className="rounded-md p-2 hover:bg-surface-muted"
            onClick={onClose}
            disabled={saving}
          >
            <X className="size-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
          noValidate
        >
          <div className="grid gap-4 overflow-y-auto px-5 py-5 sm:grid-cols-2">
            <TextField
              label={t('products.name_ar')}
              value={form.name_ar}
              onChange={(e) => set('name_ar', e.target.value)}
              error={errors.name_ar}
              dir="rtl"
            />
            <TextField
              label={t('products.name_en')}
              value={form.name_en}
              onChange={(e) => set('name_en', e.target.value)}
              error={errors.name_en}
              dir="ltr"
            />
            <TextAreaField
              label={t('products.description_ar')}
              value={form.description_ar}
              onChange={(e) => set('description_ar', e.target.value)}
              dir="rtl"
            />
            <TextAreaField
              label={t('products.description_en')}
              value={form.description_en}
              onChange={(e) => set('description_en', e.target.value)}
              dir="ltr"
            />
            <TextField
              label={t('products.brand')}
              value={form.brand}
              onChange={(e) => set('brand', e.target.value)}
              error={errors.brand}
            />
            <TextField
              label={t('products.sku')}
              value={form.sku}
              onChange={(e) => set('sku', e.target.value)}
              error={errors.sku}
              dir="ltr"
            />
            <TextField
              label={t('products.viscosity')}
              value={form.viscosity_or_grade}
              onChange={(e) => set('viscosity_or_grade', e.target.value)}
              dir="ltr"
            />
            <TextField
              label={t('products.volume')}
              value={form.volume}
              onChange={(e) => set('volume', e.target.value)}
              dir="ltr"
            />
            <TextField
              label={t('products.standard')}
              value={form.standard_rating}
              onChange={(e) => set('standard_rating', e.target.value)}
              dir="ltr"
            />
            <TextField
              label={t('products.price')}
              value={form.price_lyd}
              onChange={(e) => set('price_lyd', e.target.value)}
              error={errors.price_lyd}
              inputMode="numeric"
              className="tabular-nums"
              dir="ltr"
            />
            <SelectField
              label={t('products.vehicle')}
              value={form.vehicle_type}
              onChange={(e) =>
                set('vehicle_type', e.target.value as VehicleType)
              }
              options={[
                { value: 'cars', label: t('products.vehicle.cars') },
                { value: 'trucks', label: t('products.vehicle.trucks') },
                { value: 'both', label: t('products.vehicle.both') },
              ]}
            />
            <SelectField
              label={t('products.category')}
              value={form.category}
              onChange={(e) =>
                set('category', e.target.value as ProductCategory)
              }
              options={[
                { value: 'oils', label: t('products.category.oils') },
                { value: 'filters', label: t('products.category.filters') },
                { value: 'fluids', label: t('products.category.fluids') },
                { value: 'services', label: t('products.category.services') },
              ]}
            />
            <TextField
              label={t('products.sort')}
              value={form.sort_order}
              onChange={(e) => set('sort_order', e.target.value)}
              error={errors.sort_order}
              inputMode="numeric"
              className="tabular-nums"
              dir="ltr"
            />
            <div className="space-y-3 sm:col-span-2">
              <TextField
                label={t('products.imageUrl')}
                value={form.image_url}
                onChange={(e) => set('image_url', e.target.value)}
                hint={t('products.imageHint')}
                dir="ltr"
              />
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border-subtle bg-surface-muted px-4 text-sm font-bold text-charcoal hover:bg-surface-silver">
                  <ImagePlus className="size-4 text-brand" />
                  {uploading ? t('common.uploading') : t('common.upload')}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                    className="sr-only"
                    disabled={uploading || saving}
                    onChange={(e) => handleUpload(e.target.files?.[0])}
                  />
                </label>
                {uploadError ? (
                  <p className="text-xs font-medium text-danger">{uploadError}</p>
                ) : null}
              </div>
              {form.image_url ? (
                <div className="overflow-hidden rounded-lg border border-border-subtle bg-surface-muted">
                  <p className="border-b border-border-subtle px-3 py-2 text-xs font-bold uppercase tracking-wide text-muted">
                    {t('common.preview')}
                  </p>
                  <img
                    src={form.image_url}
                    alt=""
                    className="mx-auto max-h-48 w-full object-contain p-4"
                    onError={(e) => {
                      ;(e.currentTarget as HTMLImageElement).style.opacity = '0.3'
                    }}
                  />
                </div>
              ) : null}
            </div>
            <ToggleField
              label={t('products.featured')}
              checked={form.is_featured}
              onChange={(v) => set('is_featured', v)}
            />
            <ToggleField
              label={t('products.inStock')}
              checked={form.in_stock}
              onChange={(v) => set('in_stock', v)}
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-border-subtle bg-surface-muted/50 px-5 py-4">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={saving}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={saving}>
              {saving ? t('common.saving') : t('common.save')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
