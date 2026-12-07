export type IntegrationScope = 'products:read' | 'full:read'

export interface IntegrationKey {
  id: string
  name: string
  key_value: string
  scope: IntegrationScope
  is_active: boolean
  created_at: string
  last_used_at: string | null
  /** local | remote — where the key is currently persisted */
  source?: 'local' | 'remote'
}

export interface IntegrationKeyCreateInput {
  name: string
  scope: IntegrationScope
}

export interface IntegrationProduct {
  id: string
  sku: string
  name_ar: string
  name_en: string
  category: string
  price: number
  unit: string
  stock: number | 'in_stock' | 'out_of_stock'
  is_active: boolean
  image_url: string | null
  description: string
  updated_at: string
}

export interface IntegrationCategory {
  id: string
  name_ar: string
  name_en: string
  product_count: number
}

export interface FullStoreIntegrationData {
  store: {
    name: string
    exported_at: string
  }
  summary: {
    total_products: number
    active_products: number
    out_of_stock_count: number
    categories_count: number
  }
  categories: IntegrationCategory[]
  products: IntegrationProduct[]
  loyalty_and_store_data?: {
    loyalty_settings: Record<string, unknown> | null
    loyalty_codes: Array<Record<string, unknown>>
    loyalty_ledger: Array<Record<string, unknown>>
  }
}
