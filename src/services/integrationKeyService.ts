import type {
  IntegrationKey,
  IntegrationKeyCreateInput,
  IntegrationScope,
} from '@/types/integration'
import { SUPABASE_URL } from '@/lib/supabase'

const STORAGE_KEY = 'almasfah_admin_integration_keys_v1'

function readStore(): IntegrationKey[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as IntegrationKey[]
    if (!Array.isArray(parsed)) return []
    return parsed
  } catch {
    return []
  }
}

function writeStore(rows: IntegrationKey[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows))
}

function createSecret(): string {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  const body = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `amk_${body}`
}

export function listIntegrationKeys(): IntegrationKey[] {
  return readStore().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function createIntegrationKey(
  input: IntegrationKeyCreateInput,
): IntegrationKey {
  const label = input.label.trim()
  if (!label) throw new Error('Label required')

  const scope: IntegrationScope =
    input.scope === 'full:read' ? 'full:read' : 'products:read'

  const next: IntegrationKey = {
    id: crypto.randomUUID(),
    label,
    key: createSecret(),
    scope,
    status: 'active',
    createdAt: new Date().toISOString(),
  }

  const rows = [next, ...readStore()]
  writeStore(rows)
  return next
}

export function setIntegrationKeyStatus(
  id: string,
  status: IntegrationKey['status'],
): IntegrationKey | null {
  const rows = readStore()
  const index = rows.findIndex((row) => row.id === id)
  if (index < 0) return null
  rows[index] = { ...rows[index], status }
  writeStore(rows)
  return rows[index]
}

export function deleteIntegrationKey(id: string): boolean {
  const rows = readStore()
  const next = rows.filter((row) => row.id !== id)
  if (next.length === rows.length) return false
  writeStore(next)
  return true
}

export function markIntegrationKeyCopied(id: string): void {
  const rows = readStore()
  const index = rows.findIndex((row) => row.id === id)
  if (index < 0) return
  rows[index] = { ...rows[index], lastCopiedAt: new Date().toISOString() }
  writeStore(rows)
}

export function getProductsEndpointUrl(): string {
  return `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/products`
}

export function getIntegrationBaseUrl(): string {
  return SUPABASE_URL.replace(/\/$/, '')
}

export const SAMPLE_PRODUCTS_RESPONSE = {
  data: [
    {
      id: '00000000-0000-0000-0000-000000000001',
      sku: 'MOBIL-5W30',
      name_ar: 'زيت محرك 5W-30',
      name_en: 'Engine Oil 5W-30',
      category: 'oils',
      price_lyd: 85,
      volume: '4L',
      in_stock: true,
      is_featured: true,
    },
  ],
}
