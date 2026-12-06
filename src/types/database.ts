export type Locale = 'ar' | 'en'

export type VehicleType = 'cars' | 'trucks' | 'both'
export type ProductCategory = 'oils' | 'filters' | 'fluids' | 'services'

export interface Product {
  id: string
  sku: string
  name_ar: string
  name_en: string
  description_ar: string
  description_en: string
  brand: string
  viscosity_or_grade: string | null
  volume: string | null
  standard_rating: string | null
  vehicle_type: VehicleType
  category: ProductCategory
  /** Whole LYD amount stored as numeric in Supabase. */
  price_lyd: number
  image_url: string | null
  is_featured: boolean
  in_stock: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export type ProductInsert = Omit<Product, 'id' | 'created_at' | 'updated_at'> & {
  id?: string
}

export type ProductUpdate = Partial<Omit<Product, 'id' | 'created_at' | 'updated_at'>>

export interface SiteContent {
  id: string
  hero_badge_ar: string
  hero_badge_en: string
  hero_title_ar: string
  hero_title_en: string
  hero_subtitle_ar: string
  hero_subtitle_en: string
  goal_title_ar: string
  goal_title_en: string
  goal_mission_ar: string
  goal_mission_en: string
  goal_vision_ar: string
  goal_vision_en: string
  goal_values_ar: string[]
  goal_values_en: string[]
  updated_at: string
}

export interface WhatsAppNumberEntry {
  id: string
  number: string
  label_ar: string
  label_en: string
  wa_link_number: string
}

export interface PhoneNumberEntry {
  id: string
  number: string
  label_ar: string
  label_en: string
}

export interface ContactSettings {
  id: string
  order_whatsapp_number: string
  order_whatsapp_display: string
  whatsapp_numbers: WhatsAppNumberEntry[]
  phone_numbers: PhoneNumberEntry[]
  facebook_url: string
  location_ar: string
  location_en: string
  maps_url: string
  working_hours_ar: string
  working_hours_en: string
  updated_at: string
}

export type AsyncState = 'idle' | 'loading' | 'saving' | 'error' | 'success'
