export function createLocalId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
}

export function normalizeWaLinkNumber(displayOrDigits: string): string {
  const digits = displayOrDigits.replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('218')) return digits
  if (digits.startsWith('0') && digits.length >= 10) {
    return `218${digits.slice(1)}`
  }
  if (digits.length === 9) return `218${digits}`
  return digits
}
