import { supabase } from '@/lib/supabase'
import type { SiteContent } from '@/types/database'
import { withRetry } from '@/utils/retry'

const CONTENT_ID = 'main_content'

export async function getSiteContent(): Promise<SiteContent> {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('site_content')
      .select('*')
      .eq('id', CONTENT_ID)
      .single()

    if (error) throw new Error(error.message || 'Failed to load site content')
    return data as SiteContent
  })
}

export async function updateSiteContent(
  patch: Omit<SiteContent, 'id' | 'updated_at'>,
): Promise<SiteContent> {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('site_content')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', CONTENT_ID)
      .select('*')
      .single()

    if (error) throw new Error(error.message || 'Failed to update site content')
    return data as SiteContent
  })
}
