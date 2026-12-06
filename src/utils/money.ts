/** Parse a price field into a non-negative integer LYD amount. */
export function parseLydInput(raw: string | number): number | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return null
    return Math.round(raw)
  }
  const cleaned = raw.replace(/[^\d]/g, '').trim()
  if (!cleaned) return null
  const value = Number.parseInt(cleaned, 10)
  if (!Number.isFinite(value) || value < 0) return null
  return value
}

export function formatLyd(amount: number, locale: 'ar' | 'en'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0
  const formatted = new Intl.NumberFormat(locale === 'ar' ? 'ar-LY' : 'en-LY', {
    maximumFractionDigits: 0,
  }).format(safe)
  return locale === 'ar' ? `${formatted} د.ل` : `LYD ${formatted}`
}
