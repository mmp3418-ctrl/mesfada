import { useCallback, useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { ErrorBlock, LoadingBlock } from '@/components/ui/StateBlock'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import {
  getContactSettings,
  updateContactSettings,
} from '@/services/contactService'
import type {
  ContactSettings,
  PhoneNumberEntry,
  WhatsAppNumberEntry,
} from '@/types/database'
import { createLocalId, normalizeWaLinkNumber } from '@/utils/id'

type ContactForm = Omit<ContactSettings, 'id' | 'updated_at'>

function toForm(data: ContactSettings): ContactForm {
  return {
    order_whatsapp_number: data.order_whatsapp_number ?? '',
    order_whatsapp_display: data.order_whatsapp_display ?? '',
    whatsapp_numbers: structuredClone(data.whatsapp_numbers ?? []),
    phone_numbers: structuredClone(data.phone_numbers ?? []),
    facebook_url: data.facebook_url ?? '',
    location_ar: data.location_ar ?? '',
    location_en: data.location_en ?? '',
    maps_url: data.maps_url ?? '',
    working_hours_ar: data.working_hours_ar ?? '',
    working_hours_en: data.working_hours_en ?? '',
  }
}

export function ContactPage() {
  const { t } = useLanguage()
  const { push } = useToast()
  const [form, setForm] = useState<ContactForm | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getContactSettings()
      setForm(toForm(data))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    void load()
  }, [load])

  function patchRoot<K extends keyof ContactForm>(key: K, value: ContactForm[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  function updateWa(index: number, patch: Partial<WhatsAppNumberEntry>) {
    setForm((prev) => {
      if (!prev) return prev
      const next = [...prev.whatsapp_numbers]
      next[index] = { ...next[index], ...patch }
      return { ...prev, whatsapp_numbers: next }
    })
  }

  function updatePhone(index: number, patch: Partial<PhoneNumberEntry>) {
    setForm((prev) => {
      if (!prev) return prev
      const next = [...prev.phone_numbers]
      next[index] = { ...next[index], ...patch }
      return { ...prev, phone_numbers: next }
    })
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!form || saving) return
    setSaving(true)
    try {
      await updateContactSettings({
        order_whatsapp_number: form.order_whatsapp_number.trim(),
        order_whatsapp_display: form.order_whatsapp_display.trim(),
        whatsapp_numbers: form.whatsapp_numbers.map((item) => ({
          ...item,
          number: item.number.trim(),
          label_ar: item.label_ar.trim(),
          label_en: item.label_en.trim(),
          wa_link_number:
            normalizeWaLinkNumber(item.wa_link_number || item.number) ||
            item.wa_link_number.trim(),
        })),
        phone_numbers: form.phone_numbers.map((item) => ({
          ...item,
          number: item.number.trim(),
          label_ar: item.label_ar.trim(),
          label_en: item.label_en.trim(),
        })),
        facebook_url: form.facebook_url.trim(),
        location_ar: form.location_ar.trim(),
        location_en: form.location_en.trim(),
        maps_url: form.maps_url.trim(),
        working_hours_ar: form.working_hours_ar.trim(),
        working_hours_en: form.working_hours_en.trim(),
      })
      push(t('contact.saved'), 'success')
      await load()
    } catch (err) {
      push(err instanceof Error ? err.message : t('common.error'), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingBlock label={t('common.loading')} />
  if (error || !form)
    return (
      <ErrorBlock
        message={error || t('common.error')}
        onRetry={() => void load()}
        retryLabel={t('common.retry')}
      />
    )

  return (
    <form onSubmit={handleSave} className="space-y-6" noValidate>
      <section className="panel-surface overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border-subtle px-5 py-4">
          <span className="h-8 w-1.5 rounded-full accent-rail" />
          <h2 className="text-base font-extrabold text-obsidian">
            {t('contact.orderWa')}
          </h2>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <TextField
            label={t('contact.orderWaNumber')}
            value={form.order_whatsapp_number}
            onChange={(e) => patchRoot('order_whatsapp_number', e.target.value)}
            dir="ltr"
            className="tabular-nums"
          />
          <TextField
            label={t('contact.orderWaDisplay')}
            value={form.order_whatsapp_display}
            onChange={(e) => patchRoot('order_whatsapp_display', e.target.value)}
            dir="ltr"
            className="tabular-nums"
          />
        </div>
      </section>

      <section className="panel-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="h-8 w-1.5 rounded-full accent-rail" />
            <h2 className="text-base font-extrabold text-obsidian">
              {t('contact.waList')}
            </h2>
          </div>
          <Button
            variant="secondary"
            type="button"
            onClick={() =>
              patchRoot('whatsapp_numbers', [
                ...form.whatsapp_numbers,
                {
                  id: createLocalId('wa'),
                  number: '',
                  label_ar: '',
                  label_en: '',
                  wa_link_number: '',
                },
              ])
            }
          >
            <Plus className="size-4" />
            {t('contact.addWa')}
          </Button>
        </div>
        <div className="space-y-4 p-5">
          {form.whatsapp_numbers.length === 0 ? (
            <p className="text-sm text-muted">{t('common.empty')}</p>
          ) : (
            form.whatsapp_numbers.map((item, index) => (
              <div
                key={item.id}
                className="grid gap-3 rounded-lg border border-border-subtle bg-surface-muted/40 p-4 sm:grid-cols-2"
              >
                <TextField
                  label={t('contact.label_ar')}
                  value={item.label_ar}
                  onChange={(e) => updateWa(index, { label_ar: e.target.value })}
                  dir="rtl"
                />
                <TextField
                  label={t('contact.label_en')}
                  value={item.label_en}
                  onChange={(e) => updateWa(index, { label_en: e.target.value })}
                  dir="ltr"
                />
                <TextField
                  label={t('contact.number')}
                  value={item.number}
                  onChange={(e) => updateWa(index, { number: e.target.value })}
                  dir="ltr"
                  className="tabular-nums"
                />
                <TextField
                  label={t('contact.waLink')}
                  value={item.wa_link_number}
                  onChange={(e) =>
                    updateWa(index, { wa_link_number: e.target.value })
                  }
                  dir="ltr"
                  className="tabular-nums"
                />
                <div className="sm:col-span-2 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-danger"
                    onClick={() =>
                      patchRoot(
                        'whatsapp_numbers',
                        form.whatsapp_numbers.filter((_, i) => i !== index),
                      )
                    }
                  >
                    <Trash2 className="size-4" />
                    {t('common.delete')}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="panel-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="h-8 w-1.5 rounded-full accent-rail" />
            <h2 className="text-base font-extrabold text-obsidian">
              {t('contact.phoneList')}
            </h2>
          </div>
          <Button
            variant="secondary"
            type="button"
            onClick={() =>
              patchRoot('phone_numbers', [
                ...form.phone_numbers,
                {
                  id: createLocalId('tel'),
                  number: '',
                  label_ar: '',
                  label_en: '',
                },
              ])
            }
          >
            <Plus className="size-4" />
            {t('contact.addPhone')}
          </Button>
        </div>
        <div className="space-y-4 p-5">
          {form.phone_numbers.length === 0 ? (
            <p className="text-sm text-muted">{t('common.empty')}</p>
          ) : (
            form.phone_numbers.map((item, index) => (
              <div
                key={item.id}
                className="grid gap-3 rounded-lg border border-border-subtle bg-surface-muted/40 p-4 sm:grid-cols-2"
              >
                <TextField
                  label={t('contact.label_ar')}
                  value={item.label_ar}
                  onChange={(e) =>
                    updatePhone(index, { label_ar: e.target.value })
                  }
                  dir="rtl"
                />
                <TextField
                  label={t('contact.label_en')}
                  value={item.label_en}
                  onChange={(e) =>
                    updatePhone(index, { label_en: e.target.value })
                  }
                  dir="ltr"
                />
                <TextField
                  label={t('contact.number')}
                  value={item.number}
                  onChange={(e) => updatePhone(index, { number: e.target.value })}
                  dir="ltr"
                  className="tabular-nums"
                />
                <div className="flex items-end justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-danger"
                    onClick={() =>
                      patchRoot(
                        'phone_numbers',
                        form.phone_numbers.filter((_, i) => i !== index),
                      )
                    }
                  >
                    <Trash2 className="size-4" />
                    {t('common.delete')}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="panel-surface overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border-subtle px-5 py-4">
          <span className="h-8 w-1.5 rounded-full accent-rail" />
          <h2 className="text-base font-extrabold text-obsidian">
            {t('contact.facebook')}
          </h2>
        </div>
        <div className="p-5">
          <TextField
            label={t('contact.facebook')}
            value={form.facebook_url}
            onChange={(e) => patchRoot('facebook_url', e.target.value)}
            dir="ltr"
          />
        </div>
      </section>

      <section className="panel-surface overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border-subtle px-5 py-4">
          <span className="h-8 w-1.5 rounded-full accent-rail" />
          <h2 className="text-base font-extrabold text-obsidian">
            {t('contact.location')}
          </h2>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <TextField
            label={t('contact.location_ar')}
            value={form.location_ar}
            onChange={(e) => patchRoot('location_ar', e.target.value)}
            dir="rtl"
          />
          <TextField
            label={t('contact.location_en')}
            value={form.location_en}
            onChange={(e) => patchRoot('location_en', e.target.value)}
            dir="ltr"
          />
          <TextField
            label={t('contact.maps')}
            value={form.maps_url}
            onChange={(e) => patchRoot('maps_url', e.target.value)}
            dir="ltr"
            className="sm:col-span-2"
          />
          <TextField
            label={t('contact.hours_ar')}
            value={form.working_hours_ar}
            onChange={(e) => patchRoot('working_hours_ar', e.target.value)}
            dir="rtl"
          />
          <TextField
            label={t('contact.hours_en')}
            value={form.working_hours_en}
            onChange={(e) => patchRoot('working_hours_en', e.target.value)}
            dir="ltr"
          />
        </div>
      </section>

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          {saving ? t('common.saving') : t('common.save')}
        </Button>
      </div>
    </form>
  )
}
