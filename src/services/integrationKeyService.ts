import { SUPABASE_URL, supabase } from '@/lib/supabase'
import type {
  IntegrationKey,
  IntegrationKeyCreateInput,
  IntegrationScope,
} from '@/types/integration'

const STORAGE_KEY = 'almasfah_admin_integration_keys_v2'

type RemoteApiKeyRow = {
  id: string
  name: string
  key_value: string
  scope: string
  is_active: boolean
  created_at: string
  last_used_at: string | null
}

function createSecret(): string {
  const bytes = new Uint8Array(18)
  crypto.getRandomValues(bytes)
  const body = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `msf_live_${body}`
}

function normalizeScope(scope: string): IntegrationScope {
  return scope === 'full:read' ? 'full:read' : 'products:read'
}

function fromRemote(row: RemoteApiKeyRow): IntegrationKey {
  return {
    id: row.id,
    name: row.name,
    key_value: row.key_value,
    scope: normalizeScope(row.scope),
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
    last_used_at: row.last_used_at,
    source: 'remote',
  }
}

function readLocal(): IntegrationKey[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      // migrate v1 if present
      const legacy = localStorage.getItem('almasfah_admin_integration_keys_v1')
      if (!legacy) return []
      const parsed = JSON.parse(legacy) as Array<Record<string, unknown>>
      const migrated = parsed.map((row) => ({
        id: String(row.id ?? crypto.randomUUID()),
        name: String(row.label ?? row.name ?? 'مفتاح'),
        key_value: String(row.key ?? row.key_value ?? createSecret()),
        scope: normalizeScope(String(row.scope ?? 'products:read')),
        is_active:
          row.status === 'revoked' || row.is_active === false ? false : true,
        created_at: String(row.createdAt ?? row.created_at ?? new Date().toISOString()),
        last_used_at: (row.last_used_at as string | null) ?? null,
        source: 'local' as const,
      }))
      writeLocal(migrated)
      return migrated
    }
    const parsed = JSON.parse(raw) as IntegrationKey[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocal(rows: IntegrationKey[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows))
}

async function tryListRemote(): Promise<IntegrationKey[] | null> {
  try {
    const { data, error } = await supabase
      .from('api_keys')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) return null
    return ((data ?? []) as RemoteApiKeyRow[]).map(fromRemote)
  } catch {
    return null
  }
}

export async function listIntegrationKeys(): Promise<IntegrationKey[]> {
  const remote = await tryListRemote()
  if (remote) {
    // keep a local mirror for offline resilience
    writeLocal(remote.map((row) => ({ ...row, source: 'local' })))
    return remote
  }
  return readLocal().sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function createIntegrationKey(
  input: IntegrationKeyCreateInput,
): Promise<IntegrationKey> {
  const name = input.name.trim()
  if (!name) throw new Error('Label required')
  const scope = normalizeScope(input.scope)
  const key_value = createSecret()

  try {
    const { data, error } = await supabase
      .from('api_keys')
      .insert({
        name,
        key_value,
        scope,
        is_active: true,
        last_used_at: null,
      })
      .select('*')
      .single()

    if (!error && data) {
      const remote = fromRemote(data as RemoteApiKeyRow)
      const local = readLocal().filter((row) => row.id !== remote.id)
      writeLocal([ { ...remote, source: 'local' }, ...local ])
      return remote
    }
  } catch {
    /* fallback local */
  }

  const localRow: IntegrationKey = {
    id: crypto.randomUUID(),
    name,
    key_value,
    scope,
    is_active: true,
    created_at: new Date().toISOString(),
    last_used_at: null,
    source: 'local',
  }
  writeLocal([localRow, ...readLocal()])
  return localRow
}

export async function setIntegrationKeyActive(
  id: string,
  is_active: boolean,
): Promise<IntegrationKey | null> {
  try {
    const { data, error } = await supabase
      .from('api_keys')
      .update({ is_active })
      .eq('id', id)
      .select('*')
      .single()
    if (!error && data) {
      const remote = fromRemote(data as RemoteApiKeyRow)
      const local = readLocal()
      const idx = local.findIndex((row) => row.id === id)
      if (idx >= 0) {
        local[idx] = { ...remote, source: 'local' }
        writeLocal(local)
      }
      return remote
    }
  } catch {
    /* fallback */
  }

  const local = readLocal()
  const idx = local.findIndex((row) => row.id === id)
  if (idx < 0) return null
  local[idx] = { ...local[idx], is_active }
  writeLocal(local)
  return local[idx]
}

export async function deleteIntegrationKey(id: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('api_keys').delete().eq('id', id)
    if (!error) {
      writeLocal(readLocal().filter((row) => row.id !== id))
      return true
    }
  } catch {
    /* fallback */
  }

  const next = readLocal().filter((row) => row.id !== id)
  const changed = next.length !== readLocal().length
  writeLocal(next)
  return changed
}

export async function touchIntegrationKeyUsed(id: string): Promise<void> {
  const now = new Date().toISOString()
  try {
    await supabase.from('api_keys').update({ last_used_at: now }).eq('id', id)
  } catch {
    /* ignore */
  }
  const local = readLocal()
  const idx = local.findIndex((row) => row.id === id)
  if (idx >= 0) {
    local[idx] = { ...local[idx], last_used_at: now }
    writeLocal(local)
  }
}

export async function findIntegrationKeyByValue(
  keyValue: string,
): Promise<IntegrationKey | null> {
  const trimmed = keyValue.trim()
  if (!trimmed) return null

  try {
    const { data, error } = await supabase
      .from('api_keys')
      .select('*')
      .eq('key_value', trimmed)
      .maybeSingle()
    if (!error && data) return fromRemote(data as RemoteApiKeyRow)
  } catch {
    /* fallback */
  }

  return (
    readLocal().find((row) => row.key_value === trimmed && row.is_active) ??
    readLocal().find((row) => row.key_value === trimmed) ??
    null
  )
}

export function getProductsEndpointUrl(): string {
  return `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/products`
}

export function getIntegrationBaseUrl(): string {
  return SUPABASE_URL.replace(/\/$/, '')
}

export function buildCurlExample(apiKey: string): string {
  const endpoint = getProductsEndpointUrl()
  return `curl -s "${endpoint}?select=*&order=sort_order.asc" \\
  -H "x-api-key: ${apiKey}" \\
  -H "Accept: application/json"`
}

export function buildFetchExample(apiKey: string): string {
  const endpoint = getProductsEndpointUrl()
  return `const res = await fetch("${endpoint}?select=*&order=sort_order.asc", {
  headers: {
    "x-api-key": "${apiKey}",
    "Accept": "application/json"
  }
});
const products = await res.json();
console.log(products);`
}
