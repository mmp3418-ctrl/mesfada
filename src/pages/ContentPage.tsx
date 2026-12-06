import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { TextAreaField, TextField } from '@/components/ui/Field'
import { ErrorBlock, LoadingBlock } from '@/components/ui/StateBlock'
import { useLanguage } from '@/context/LanguageContext'
import { useToast } from '@/context/ToastContext'
import { getSiteContent, updateSiteContent } from '@/services/contentService'
import type { SiteContent } from '@/types/database'

type ContentForm = Omit<SiteContent, 'id' | 'updated_at' | 'goal_values_ar' | 'goal_values_en'> & {
  goal_values_ar: string
  goal_values_en: string
}

function toForm(data: SiteContent): ContentForm {
  return {
    hero_badge_ar: data.hero_badge_ar ?? '',
    hero_badge_en: data.hero_badge_en ?? '',
    hero_title_ar: data.hero_title_ar ?? '',
    hero_title_en: data.hero_title_en ?? '',
    hero_subtitle_ar: data.hero_subtitle_ar ?? '',
    hero_subtitle_en: data.hero_subtitle_en ?? '',
    goal_title_ar: data.goal_title_ar ?? '',
    goal_title_en: data.goal_title_en ?? '',
    goal_mission_ar: data.goal_mission_ar ?? '',
    goal_mission_en: data.goal_mission_en ?? '',
    goal_vision_ar: data.goal_vision_ar ?? '',
    goal_vision_en: data.goal_vision_en ?? '',
    goal_values_ar: (data.goal_values_ar ?? []).join('\n'),
    goal_values_en: (data.goal_values_en ?? []).join('\n'),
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
      setError(err instanceof Error ? err.message : t('common.error'))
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
      await updateSiteContent({
        hero_badge_ar: form.hero_badge_ar.trim(),
        hero_badge_en: form.hero_badge_en.trim(),
        hero_title_ar: form.hero_title_ar.trim(),
        hero_title_en: form.hero_title_en.trim(),
        hero_subtitle_ar: form.hero_subtitle_ar.trim(),
        hero_subtitle_en: form.hero_subtitle_en.trim(),
        goal_title_ar: form.goal_title_ar.trim(),
        goal_title_en: form.goal_title_en.trim(),
        goal_mission_ar: form.goal_mission_ar.trim(),
        goal_mission_en: form.goal_mission_en.trim(),
        goal_vision_ar: form.goal_vision_ar.trim(),
        goal_vision_en: form.goal_vision_en.trim(),
        goal_values_ar: linesToList(form.goal_values_ar),
        goal_values_en: linesToList(form.goal_values_en),
      })
      push(t('content.saved'), 'success')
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
          <h2 className="text-base font-extrabold text-obsidian">{t('content.hero')}</h2>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <TextField
            label={t('content.badge_ar')}
            value={form.hero_badge_ar}
            onChange={(e) => patch('hero_badge_ar', e.target.value)}
            dir="rtl"
          />
          <TextField
            label={t('content.badge_en')}
            value={form.hero_badge_en}
            onChange={(e) => patch('hero_badge_en', e.target.value)}
            dir="ltr"
          />
          <TextAreaField
            label={t('content.title_ar')}
            value={form.hero_title_ar}
            onChange={(e) => patch('hero_title_ar', e.target.value)}
            dir="rtl"
          />
          <TextAreaField
            label={t('content.title_en')}
            value={form.hero_title_en}
            onChange={(e) => patch('hero_title_en', e.target.value)}
            dir="ltr"
          />
          <TextAreaField
            label={t('content.subtitle_ar')}
            value={form.hero_subtitle_ar}
            onChange={(e) => patch('hero_subtitle_ar', e.target.value)}
            dir="rtl"
          />
          <TextAreaField
            label={t('content.subtitle_en')}
            value={form.hero_subtitle_en}
            onChange={(e) => patch('hero_subtitle_en', e.target.value)}
            dir="ltr"
          />
        </div>
      </section>

      <section className="panel-surface overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border-subtle px-5 py-4">
          <span className="h-8 w-1.5 rounded-full accent-rail" />
          <h2 className="text-base font-extrabold text-obsidian">{t('content.goal')}</h2>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <TextField
            label={t('content.goalTitle_ar')}
            value={form.goal_title_ar}
            onChange={(e) => patch('goal_title_ar', e.target.value)}
            dir="rtl"
          />
          <TextField
            label={t('content.goalTitle_en')}
            value={form.goal_title_en}
            onChange={(e) => patch('goal_title_en', e.target.value)}
            dir="ltr"
          />
          <TextAreaField
            label={t('content.mission_ar')}
            value={form.goal_mission_ar}
            onChange={(e) => patch('goal_mission_ar', e.target.value)}
            dir="rtl"
          />
          <TextAreaField
            label={t('content.mission_en')}
            value={form.goal_mission_en}
            onChange={(e) => patch('goal_mission_en', e.target.value)}
            dir="ltr"
          />
          <TextAreaField
            label={t('content.vision_ar')}
            value={form.goal_vision_ar}
            onChange={(e) => patch('goal_vision_ar', e.target.value)}
            dir="rtl"
          />
          <TextAreaField
            label={t('content.vision_en')}
            value={form.goal_vision_en}
            onChange={(e) => patch('goal_vision_en', e.target.value)}
            dir="ltr"
          />
          <TextAreaField
            label={t('content.values_ar')}
            value={form.goal_values_ar}
            onChange={(e) => patch('goal_values_ar', e.target.value)}
            dir="rtl"
          />
          <TextAreaField
            label={t('content.values_en')}
            value={form.goal_values_en}
            onChange={(e) => patch('goal_values_en', e.target.value)}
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
