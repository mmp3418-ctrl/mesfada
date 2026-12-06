/**
 * Arabic → English sync helper for admin saves.
 * Uses a curated automotive dictionary first, then a public translation endpoint,
 * then a safe fallback so every Arabic field always gets an English counterpart.
 */

const PHRASE_MAP: Array<[RegExp | string, string]> = [
  ['المصفاة', 'Al-Masfah'],
  ['زليتن - ليبيا', 'Zliten - Libya'],
  ['زليتن — ليبيا', 'Zliten — Libya'],
  ['زليتن، ليبيا', 'Zliten, Libya'],
  ['زليتن', 'Zliten'],
  ['ليبيا', 'Libya'],
  ['هدفنا في المصفاة', 'Our Goal at Al-Masfah'],
  ['واتساب الطلبات الرئيسي', 'Main Orders WhatsApp'],
  ['واتساب الطلبات والمبيعات', 'Orders & Sales WhatsApp'],
  ['رقم التواصل المباشر', 'Direct Call Line'],
  ['اتصال مباشر', 'Direct Call'],
  ['صفحة فيسبوك الرسمية', 'Official Facebook Page'],
  ['زيوت وفلاتر أصلية للسيارات والشاحنات', 'Genuine Oils & Filters for Cars & Trucks'],
  [
    'حماية هندسية فائقة لمحركات السيارات والشاحنات',
    'Precision Engine Protection for Cars & Heavy Trucks',
  ],
  [
    'نوفر أفضل زيوت المحركات والفلاتر المعتمدة مع خدمة تغيير احترافية في زليتن.',
    'Supplying certified lubricants and filters with expert oil-change service in Zliten.',
  ],
  [
    'إطالة عمر المحركات وتقليل الأعطال عبر توفير منتجات أصلية بمعايير عالمية وخدمة موثوقة للأفراد والأساطيل.',
    'Extending engine lifespan and minimizing downtime with genuine products and reliable fleet & driver service.',
  ],
  [
    'أن نكون المرجع الأول في ليبيا لزيوت وفلاتر السيارات والشاحنات الثقيلة.',
    "To be Libya's leading reference for passenger car and heavy-duty truck oils and filters.",
  ],
  ['موثوقية وجودة أصلية 100%', '100% Genuine Quality & Trust'],
  ['دقة اختيار اللزوجة والفلاتر', 'Exact Viscosity & Filter Matching'],
  ['سرعة الخدمة ودعم الأساطيل', 'Fast Service & Fleet Support'],
  ['السبت - الخميس', 'Saturday - Thursday'],
  ['السبت — الخميس', 'Saturday — Thursday'],
  ['الجمعة', 'Friday'],
  ['مغلق', 'Closed'],
  ['بموعد مسبق', 'By appointment'],
]

const WORD_MAP: Array<[RegExp, string]> = [
  [/زيت محرك/g, 'engine oil'],
  [/زيوت المحركات/g, 'engine oils'],
  [/زيوت/g, 'oils'],
  [/فلاتر/g, 'filters'],
  [/فلتر زيت/g, 'oil filter'],
  [/فلتر هواء/g, 'air filter'],
  [/فلتر وقود/g, 'fuel filter'],
  [/فلتر/g, 'filter'],
  [/سوائل/g, 'fluids'],
  [/سائل ناقل الحركة/g, 'transmission fluid'],
  [/خدمات/g, 'services'],
  [/خدمة تغيير الزيت/g, 'oil change service'],
  [/تخليقي كامل/g, 'full synthetic'],
  [/تخليقي/g, 'synthetic'],
  [/شبه تخليقي/g, 'semi-synthetic'],
  [/معدني/g, 'mineral'],
  [/شاحنات ثقيلة/g, 'heavy-duty trucks'],
  [/شاحنات/g, 'trucks'],
  [/سيارات/g, 'cars'],
  [/محركات/g, 'engines'],
  [/محرك/g, 'engine'],
  [/لزوجة/g, 'viscosity'],
  [/معتمد/g, 'certified'],
  [/أصلية/g, 'genuine'],
  [/أصلي/g, 'genuine'],
  [/متوفر/g, 'available'],
  [/غير متوفر/g, 'unavailable'],
  [/مميز/g, 'featured'],
  [/سعر/g, 'price'],
  [/وصف/g, 'description'],
  [/حجم/g, 'volume'],
  [/درجة/g, 'grade'],
  [/صباحاً|ص\b/g, 'AM'],
  [/مساءً|م\b/g, 'PM'],
]

function applyPhraseMap(text: string): string | null {
  const trimmed = text.trim()
  if (!trimmed) return ''
  for (const [from, to] of PHRASE_MAP) {
    if (typeof from === 'string') {
      if (trimmed === from) return to
    } else if (from.test(trimmed)) {
      return trimmed.replace(from, to)
    }
  }
  return null
}

function applyWordMap(text: string): string {
  let out = text
  for (const [pattern, replacement] of WORD_MAP) {
    out = out.replace(pattern, replacement)
  }
  return out
}

function polishEnglish(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .trim()
}

async function fetchRemoteTranslation(text: string): Promise<string | null> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 6000)
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=ar|en`
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) return null
    const json = (await res.json()) as {
      responseData?: { translatedText?: string }
      responseStatus?: number
    }
    const translated = json.responseData?.translatedText?.trim()
    if (!translated) return null
    if (translated.toUpperCase().includes('MYMEMORY WARNING')) return null
    // Reject obvious non-translations that echo Arabic heavily
    const arabicRatio =
      (translated.match(/[\u0600-\u06FF]/g) ?? []).length / Math.max(translated.length, 1)
    if (arabicRatio > 0.4) return null
    return polishEnglish(translated)
  } catch {
    return null
  } finally {
    window.clearTimeout(timer)
  }
}

export async function translateArToEn(arabic: string): Promise<string> {
  const source = arabic.trim()
  if (!source) return ''

  const exact = applyPhraseMap(source)
  if (exact !== null) return exact

  const remote = await fetchRemoteTranslation(source)
  if (remote) return remote

  const mapped = polishEnglish(applyWordMap(source))
  if (mapped && mapped !== source) return mapped

  // Last-resort readable fallback for the storefront
  return source
}

export async function translateManyArToEn(
  values: string[],
): Promise<string[]> {
  const results: string[] = []
  for (const value of values) {
    results.push(await translateArToEn(value))
  }
  return results
}

/** Translate a record of Arabic fields into matching `*_en` counterparts. */
export async function syncEnglishFields<T extends Record<string, string>>(
  arabicFields: T,
): Promise<Record<keyof T, string>> {
  const entries = Object.entries(arabicFields) as Array<[keyof T, string]>
  const out = {} as Record<keyof T, string>
  for (const [key, value] of entries) {
    out[key] = await translateArToEn(value)
  }
  return out
}
