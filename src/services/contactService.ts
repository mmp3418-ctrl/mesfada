import { supabase } from '@/lib/supabase'
import type { ContactSettings } from '@/types/database'

const CONTACT_ID = 'main_contact'

export async function getContactSettings(): Promise<ContactSettings> {
  const { data, error } = await supabase
    .from('contact_settings')
    .select('*')
    .eq('id', CONTACT_ID)
    .single()

  if (error) throw new Error(error.message || 'Failed to load contact settings')
  return data as ContactSettings
}

export async function updateContactSettings(
  patch: Omit<ContactSettings, 'id' | 'updated_at'>,
): Promise<ContactSettings> {
  const { data, error } = await supabase
    .from('contact_settings')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', CONTACT_ID)
    .select('*')
    .single()

  if (error) throw new Error(error.message || 'Failed to update contact settings')
  return data as ContactSettings
}
