import { STORAGE_BUCKET, publicStorageUrl, supabase } from '@/lib/supabase'
import type {
  Product,
  ProductInsert,
  ProductUpdate,
} from '@/types/database'
import { withRetry } from '@/utils/retry'

function asError(error: { message: string } | null, fallback: string): Error {
  return new Error(error?.message || fallback)
}

export async function listProducts(): Promise<Product[]> {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })

    if (error) throw asError(error, 'Failed to load products')
    return (data ?? []) as Product[]
  })
}

export async function createProduct(input: ProductInsert): Promise<Product> {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('products')
      .insert(input)
      .select('*')
      .single()

    if (error) throw asError(error, 'Failed to create product')
    return data as Product
  })
}

export async function updateProduct(
  id: string,
  patch: ProductUpdate,
): Promise<Product> {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('products')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single()

    if (error) throw asError(error, 'Failed to update product')
    return data as Product
  })
}

export async function deleteProduct(id: string): Promise<void> {
  return withRetry(async () => {
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) throw asError(error, 'Failed to delete product')
  })
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
])

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export interface UploadProgress {
  progress: number
}

export async function uploadProductImage(
  file: File,
  onProgress?: (progress: number) => void,
): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type) && !file.type.startsWith('image/')) {
    throw new Error('Unsupported image type')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image exceeds 5MB limit')
  }

  onProgress?.(8)
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `products/${crypto.randomUUID()}.${ext}`

  onProgress?.(25)

  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || 'image/jpeg',
  })

  if (error) throw asError(error, 'Failed to upload image')

  onProgress?.(85)
  const url = publicStorageUrl(path)
  onProgress?.(100)
  return url
}

export async function removeProductImage(imageUrl: string | null | undefined) {
  if (!imageUrl) return
  try {
    const marker = `/object/public/${STORAGE_BUCKET}/`
    const idx = imageUrl.indexOf(marker)
    if (idx < 0) return
    const path = decodeURIComponent(imageUrl.slice(idx + marker.length))
    if (!path) return
    await supabase.storage.from(STORAGE_BUCKET).remove([path])
  } catch {
    /* best-effort cleanup */
  }
}
