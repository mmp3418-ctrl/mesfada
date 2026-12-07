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
  /** Whole LYD amount stored as numeric. */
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

export interface LoyaltyCode {
  id: string
  code: string
  bonus_points: number
  multiplier: number
  min_order_amount: number
  is_single_use: boolean
  is_used: boolean
  is_active: boolean
  issued_for_order_ref: string
  used_by_customer: string
  used_at: string | null
  created_at: string
}

export type LoyaltyCodeInsert = {
  code: string
  bonus_points: number
  is_single_use: boolean
  is_active: boolean
  multiplier?: number
  min_order_amount?: number
  issued_for_order_ref?: string
}

export type LoyaltyLedgerStatus = 'pending' | 'approved' | 'rejected'

export interface LoyaltyLedgerEntry {
  id: string
  order_ref: string
  customer_name: string
  customer_phone: string
  order_subtotal: number
  base_points: number
  bonus_points: number
  total_points_earned: number
  points_redeemed: number
  discount_amount: number
  applied_code: string
  issued_next_code: string
  status: LoyaltyLedgerStatus
  notes: string
  created_at: string
}

export interface LoyaltySettings {
  id: number
  min_redeem_points: number
  lyd_per_100_points: number
  points_per_10_lyd: number
  is_redemption_enabled: boolean
  updated_at: string
}

export type LoyaltySettingsUpdate = Omit<LoyaltySettings, 'id' | 'updated_at'>
