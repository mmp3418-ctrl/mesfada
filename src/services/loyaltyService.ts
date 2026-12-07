import { supabase } from '@/lib/supabase'
import type {
  LoyaltyCode,
  LoyaltyCodeInsert,
  LoyaltyLedgerEntry,
  LoyaltyLedgerStatus,
} from '@/types/database'
import { withRetry } from '@/utils/retry'

function asError(error: { message: string } | null, fallback: string): Error {
  return new Error(error?.message || fallback)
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
    return (data ?? []) as LoyaltyLedgerEntry[]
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
    return data as LoyaltyLedgerEntry
  })
}
