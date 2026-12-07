import { supabase } from '@/lib/supabase'
import type {
  LoyaltyCode,
  LoyaltyCodeInsert,
  LoyaltyLedgerEntry,
  LoyaltyLedgerStatus,
  LoyaltySettings,
  LoyaltySettingsUpdate,
} from '@/types/database'
import { withRetry } from '@/utils/retry'

function asError(error: { message: string } | null, fallback: string): Error {
  return new Error(error?.message || fallback)
}

function toInt(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? Math.round(n) : fallback
}

function toMoney(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n) || n < 0) return fallback
  return Math.round(n * 100) / 100
}

function normalizeLedger(row: Record<string, unknown>): LoyaltyLedgerEntry {
  return {
    id: String(row.id ?? ''),
    order_ref: String(row.order_ref ?? ''),
    customer_name: String(row.customer_name ?? ''),
    customer_phone: String(row.customer_phone ?? ''),
    order_subtotal: toMoney(row.order_subtotal),
    base_points: toInt(row.base_points),
    bonus_points: toInt(row.bonus_points),
    total_points_earned: toInt(row.total_points_earned),
    points_redeemed: toInt(
      row.points_redeemed ?? row.redeemed_points ?? row.points_spent,
    ),
    discount_amount: toMoney(
      row.discount_amount ?? row.discount_lyd ?? row.redemption_discount,
    ),
    applied_code: String(row.applied_code ?? ''),
    issued_next_code: String(row.issued_next_code ?? ''),
    status: (row.status as LoyaltyLedgerStatus) || 'pending',
    notes: String(row.notes ?? ''),
    created_at: String(row.created_at ?? ''),
  }
}

export async function getLoyaltySettings(): Promise<LoyaltySettings> {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('loyalty_settings')
      .select('*')
      .eq('id', 1)
      .single()

    if (error) throw asError(error, 'Failed to load loyalty settings')
    const row = data as LoyaltySettings
    return {
      id: Number(row.id) || 1,
      min_redeem_points: toInt(row.min_redeem_points, 500),
      lyd_per_100_points: toMoney(row.lyd_per_100_points, 5),
      points_per_10_lyd: toInt(row.points_per_10_lyd, 1),
      is_redemption_enabled: Boolean(row.is_redemption_enabled),
      updated_at: String(row.updated_at ?? ''),
    }
  })
}

export async function updateLoyaltySettings(
  patch: LoyaltySettingsUpdate,
): Promise<LoyaltySettings> {
  return withRetry(async () => {
    const payload = {
      min_redeem_points: Math.max(0, Math.round(patch.min_redeem_points)),
      lyd_per_100_points: Math.max(0, Number(patch.lyd_per_100_points) || 0),
      points_per_10_lyd: Math.max(0, Math.round(patch.points_per_10_lyd)),
      is_redemption_enabled: Boolean(patch.is_redemption_enabled),
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase
      .from('loyalty_settings')
      .update(payload)
      .eq('id', 1)
      .select('*')
      .single()

    if (error) throw asError(error, 'Failed to update loyalty settings')
    return data as LoyaltySettings
  })
}

export async function listLoyaltyCodes(): Promise<LoyaltyCode[]> {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('loyalty_codes')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw asError(error, 'Failed to load loyalty codes')
    return (data ?? []) as LoyaltyCode[]
  })
}

export async function createLoyaltyCode(
  input: LoyaltyCodeInsert,
): Promise<LoyaltyCode> {
  return withRetry(async () => {
    const payload = {
      code: input.code.trim().toUpperCase(),
      bonus_points: Math.max(0, Math.round(input.bonus_points)),
      is_single_use: input.is_single_use,
      is_active: input.is_active,
      is_used: false,
      multiplier: input.multiplier ?? 1,
      min_order_amount: input.min_order_amount ?? 0,
      issued_for_order_ref: input.issued_for_order_ref?.trim() || '',
      used_by_customer: '',
      used_at: null,
    }

    const { data, error } = await supabase
      .from('loyalty_codes')
      .insert(payload)
      .select('*')
      .single()

    if (error) throw asError(error, 'Failed to create loyalty code')
    return data as LoyaltyCode
  })
}

export async function updateLoyaltyCode(
  id: string,
  patch: Partial<
    Pick<
      LoyaltyCode,
      | 'code'
      | 'bonus_points'
      | 'is_single_use'
      | 'is_active'
      | 'is_used'
      | 'issued_for_order_ref'
    >
  >,
): Promise<LoyaltyCode> {
  return withRetry(async () => {
    const next: Record<string, unknown> = { ...patch }
    if (typeof patch.code === 'string') {
      next.code = patch.code.trim().toUpperCase()
    }
    if (typeof patch.bonus_points === 'number') {
      next.bonus_points = Math.max(0, Math.round(patch.bonus_points))
    }

    const { data, error } = await supabase
      .from('loyalty_codes')
      .update(next)
      .eq('id', id)
      .select('*')
      .single()

    if (error) throw asError(error, 'Failed to update loyalty code')
    return data as LoyaltyCode
  })
}

export async function deleteLoyaltyCode(id: string): Promise<void> {
  return withRetry(async () => {
    const { error } = await supabase.from('loyalty_codes').delete().eq('id', id)
    if (error) throw asError(error, 'Failed to delete loyalty code')
  })
}

export async function listLoyaltyLedger(): Promise<LoyaltyLedgerEntry[]> {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('loyalty_ledger')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw asError(error, 'Failed to load loyalty ledger')
    return (data ?? []).map((row) =>
      normalizeLedger(row as Record<string, unknown>),
    )
  })
}

export async function updateLedgerStatus(
  id: string,
  status: LoyaltyLedgerStatus,
): Promise<LoyaltyLedgerEntry> {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('loyalty_ledger')
      .update({ status })
      .eq('id', id)
      .select('*')
      .single()

    if (error) throw asError(error, 'Failed to update ledger status')
    return normalizeLedger(data as Record<string, unknown>)
  })
}
