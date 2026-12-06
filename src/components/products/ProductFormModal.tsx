import { useEffect, useId, useState } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import {
  SelectField,
  TextAreaField,
  TextField,
  ToggleField,
} from '@/components/ui/Field'
import { ImageDropzone } from '@/components/ui/ImageDropzone'
import { useLanguage } from '@/context/LanguageContext'
import {
  removeProductImage,
  uploadProductImage,
} from '@/services/productService'
import { translateArToEn } from '@/services/translateService'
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
  description_ar: string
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
  description_ar: '',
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
    description_ar: product.description_ar ?? '',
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
  const [progress, setProgress] = useState(0)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [originalImage, setOriginalImage] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const next = product ? fromProduct(product) : emptyForm
    setForm(next)
    setOriginalImage(product?.image_url ?? null)
    setErrors({})
    setUploadError(null)
    setSaving(false)
    setUploading(false)
    setProgress(0)
  }, [open, product])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !uploading) onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose, saving, uploading])

  if (!open) return null

  const set =
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => ({ ...prev, [key]: value }))

  async function handleUpload(file: File) {
    setUploading(true)
    setUploadError(null)
    setProgress(0)
    try {
      const url = await uploadProductImage(file, setProgress)
      set('image_url', url)
    } catch {
      setUploadError(t('products.uploadFailed'))
    } finally {
      setUploading(false)
    }
  }

  async function handleRemoveImage() {
    const current = form.image_url
    set('image_url', '')
    if (current && current !== originalImage) {
      await removeProductImage(current)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const nextErrors: Partial<Record<keyof FormState, string>> = {}
    if (!form.name_ar.trim()) nextErrors.name_ar = t('common.required')
    if (!form.brand.trim()) nextErrors.brand = t('common.required')
    if (!form.sku.trim()) nextErrors.sku = t('common.required')

    const price = parseLydInput(form.price_lyd)
    if (price === null) nextErrors.price_lyd = t('products.invalidPrice')

    const sort = Number.parseInt(form.sort_order || '0', 10)
    if (!Number.isFinite(sort)) nextErrors.sort_order = t('common.required')

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0 || price === null) return

    setSaving(true)
    try {
      const [name_en, description_en] = await Promise.all([
        translateArToEn(form.name_ar),
        translateArToEn(form.description_ar),
      ])

      const payload: ProductInsert = {
        name_ar: form.name_ar.trim(),
        name_en: name_en || form.name_ar.trim(),
        description_ar: form.description_ar.trim(),
        description_en: description_en || form.description_ar.trim(),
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

      await onSubmit(payload, product?.id)

      if (
        originalImage &&
        originalImage !== payload.image_url &&
        product?.id
      ) {
        await removeProductImage(originalImage)
      }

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
        className="absolute inset-0 bg-scrim/45"
        aria-label={t('common.cancel')}
        onClick={() => !saving && !uploading && onClose()}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-border-subtle bg-surface-elevated shadow-panel sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-4">
          <div>
            <h2 id={titleId} className="text-lg font-extrabold text-obsidian">
              {product ? t('products.edit') : t('products.add')}
            </h2>
            <p className="mt-1 text-xs text-muted">{t('common.autoEnHint')}</p>
          </div>
          <button
            type="button"
            className="rounded-md p-2 hover:bg-surface-muted"
            onClick={onClose}
            disabled={saving || uploading}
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
            <div className="sm:col-span-2">
              <TextField
                label={t('products.name')}
                value={form.name_ar}
                onChange={(e) => set('name_ar', e.target.value)}
                error={errors.name_ar}
                dir="rtl"
              />
            </div>
            <div className="sm:col-span-2">
              <TextAreaField
                label={t('products.description')}
                value={form.description_ar}
                onChange={(e) => set('description_ar', e.target.value)}
                dir="rtl"
              />
            </div>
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
            <div className="space-y-2 sm:col-span-2">
              <p className="text-sm font-semibold text-charcoal">
                {t('products.image')}
              </p>
              <ImageDropzone
                value={form.image_url || null}
                uploading={uploading}
                progress={progress}
                disabled={saving}
                error={uploadError}
                onSelect={(file) => void handleUpload(file)}
                onRemove={() => void handleRemoveImage()}
              />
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
              disabled={saving || uploading}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={saving} disabled={uploading}>
              {saving ? t('common.translating') : t('common.save')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
