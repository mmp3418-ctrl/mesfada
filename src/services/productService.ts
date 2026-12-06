import { STORAGE_BUCKET, publicStorageUrl, supabase } from '@/lib/supabase'
import type {
  Product,
  ProductInsert,
  ProductUpdate,
} from '@/types/database'

function asError(error: { message: string } | null, fallback: string): Error {
  return new Error(error?.message || fallback)
}

export async function listProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) throw asError(error, 'Failed to load products')
  return (data ?? []) as Product[]
}

export async function createProduct(input: ProductInsert): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .insert(input)
    .select('*')
    .single()

  if (error) throw asError(error, 'Failed to create product')
  return data as Product
}

export async function updateProduct(
  id: string,
  patch: ProductUpdate,
): Promise<Product> {
  const { data, error } = await supabase
    .from('products')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single()

  if (error) throw asError(error, 'Failed to update product')
  return data as Product
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) throw asError(error, 'Failed to delete product')
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
])

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export async function uploadProductImage(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Unsupported image type. Use JPG, PNG, WEBP, GIF, or SVG.')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image exceeds 5MB limit.')
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `products/${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    })

  if (error) throw asError(error, 'Failed to upload image')
  return publicStorageUrl(path)
}
