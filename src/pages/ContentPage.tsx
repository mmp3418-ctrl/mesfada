import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { ErrorBlock, LoadingBlock } from '@/components/ui/StateBlock'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import { getSiteContent, updateSiteContent } from '@/services/contentService'
import {
  translateArToEn,
  translateManyArToEn,
} from '@/services/translateService'
import type { SiteContent } from '@/types/database'
import { friendlyError } from '@/utils/errors'

interface ContentForm {
  hero_badge_ar: string
  hero_title_ar: string
  hero_subtitle_ar: string
  goal_title_ar: string
  goal_mission_ar: string
  goal_vision_ar: string
  goal_values_ar: string
}

function toForm(data: SiteContent): ContentForm {
  return {
    hero_badge_ar: data.hero_badge_ar ?? '',
    hero_title_ar: data.hero_title_ar ?? '',
    hero_subtitle_ar: data.hero_subtitle_ar ?? '',
    goal_title_ar: data.goal_title_ar ?? '',
    goal_mission_ar: data.goal_mission_ar ?? '',
    goal_vision_ar: data.goal_vision_ar ?? '',
    goal_values_ar: (data.goal_values_ar ?? []).join('\n'),
  }
}

function linesToList(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

export function ContentPage() {
  const { t } = useLanguage()
  const { push } = useToast()
  const [form, setForm] = useState<ContentForm | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getSiteContent()
      setForm(toForm(data))
    } catch (err) {
      setError(friendlyError(err, t('common.error')))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    void load()
  }, [load])

  function patch<K extends keyof ContentForm>(key: K, value: ContentForm[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!form || saving) return
    setSaving(true)
    try {
      const valuesAr = linesToList(form.goal_values_ar)
      const [
        hero_badge_en,
        hero_title_en,
        hero_subtitle_en,
        goal_title_en,
        goal_mission_en,
        goal_vision_en,
        goal_values_en,
      ] = await Promise.all([
        translateArToEn(form.hero_badge_ar),
        translateArToEn(form.hero_title_ar),
        translateArToEn(form.hero_subtitle_ar),
        translateArToEn(form.goal_title_ar),
        translateArToEn(form.goal_mission_ar),
        translateArToEn(form.goal_vision_ar),
        translateManyArToEn(valuesAr),
      ])

      await updateSiteContent({
        hero_badge_ar: form.hero_badge_ar.trim(),
        hero_badge_en: hero_badge_en || form.hero_badge_ar.trim(),
        hero_title_ar: form.hero_title_ar.trim(),
        hero_title_en: hero_title_en || form.hero_title_ar.trim(),
        hero_subtitle_ar: form.hero_subtitle_ar.trim(),
        hero_subtitle_en: hero_subtitle_en || form.hero_subtitle_ar.trim(),
        goal_title_ar: form.goal_title_ar.trim(),
        goal_title_en: goal_title_en || form.goal_title_ar.trim(),
        goal_mission_ar: form.goal_mission_ar.trim(),
        goal_mission_en: goal_mission_en || form.goal_mission_ar.trim(),
        goal_vision_ar: form.goal_vision_ar.trim(),
        goal_vision_en: goal_vision_en || form.goal_vision_ar.trim(),
        goal_values_ar: valuesAr,
        goal_values_en:
          goal_values_en.length > 0 ? goal_values_en : valuesAr,
      })
      push(t('content.saved'), 'success')
      await load()
    } catch (err) {
      push(friendlyError(err, t('common.error')), 'error')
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
      <p className="rounded-lg border border-brand/20 bg-brand/5 px-4 py-3 text-sm font-medium text-ink-soft">
        {t('common.autoEnHint')}
      </p>

      <section className="panel-surface overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border-subtle px-5 py-4">
          <span className="h-8 w-1.5 rounded-full accent-rail" />
          <h2 className="text-base font-extrabold text-obsidian">
            {t('content.hero')}
          </h2>
        </div>
        <div className="grid gap-4 p-5">
          <TextField
            label={t('content.badge')}
            value={form.hero_badge_ar}
            onChange={(e) => patch('hero_badge_ar', e.target.value)}
            dir="rtl"
          />
          <TextAreaField
            label={t('content.heroTitle')}
            value={form.hero_title_ar}
            onChange={(e) => patch('hero_title_ar', e.target.value)}
            dir="rtl"
          />
          <TextAreaField
            label={t('content.subtitleField')}
            value={form.hero_subtitle_ar}
            onChange={(e) => patch('hero_subtitle_ar', e.target.value)}
            dir="rtl"
          />
        </div>
      </section>

      <section className="panel-surface overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border-subtle px-5 py-4">
          <span className="h-8 w-1.5 rounded-full accent-rail" />
          <h2 className="text-base font-extrabold text-obsidian">
            {t('content.goal')}
          </h2>
        </div>
        <div className="grid gap-4 p-5">
          <TextField
            label={t('content.goalTitle')}
            value={form.goal_title_ar}
            onChange={(e) => patch('goal_title_ar', e.target.value)}
            dir="rtl"
          />
          <TextAreaField
            label={t('content.mission')}
            value={form.goal_mission_ar}
            onChange={(e) => patch('goal_mission_ar', e.target.value)}
            dir="rtl"
          />
          <TextAreaField
            label={t('content.vision')}
            value={form.goal_vision_ar}
            onChange={(e) => patch('goal_vision_ar', e.target.value)}
            dir="rtl"
          />
          <TextAreaField
            label={t('content.values')}
            value={form.goal_values_ar}
            onChange={(e) => patch('goal_values_ar', e.target.value)}
            dir="rtl"
          />
        </div>
      </section>

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          {saving ? t('common.translating') : t('common.save')}
        </Button>
      </div>
    </form>
  )
}
