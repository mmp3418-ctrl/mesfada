import { listProducts } from '@/services/productService'
import {
  findIntegrationKeyByValue,
  touchIntegrationKeyUsed,
} from '@/services/integrationKeyService'
import {
  getLoyaltySettings,
  listLoyaltyCodes,
  listLoyaltyLedger,
} from '@/services/loyaltyService'
import type {
  FullStoreIntegrationData,
  IntegrationCategory,
  IntegrationProduct,
} from '@/types/integration'
import type { Product } from '@/types/database'

const CATEGORY_LABELS: Record<
  Product['category'],
  { id: string; name_ar: string; name_en: string }
> = {
  oils: { id: 'oils', name_ar: 'زيوت', name_en: 'Oils' },
  filters: { id: 'filters', name_ar: 'فلاتر', name_en: 'Filters' },
  fluids: { id: 'fluids', name_ar: 'سوائل', name_en: 'Fluids' },
  services: { id: 'services', name_ar: 'خدمات', name_en: 'Services' },
}

function mapProduct(product: Product): IntegrationProduct {
  return {
    id: product.id,
    sku: product.sku,
    name_ar: product.name_ar,
    name_en: product.name_en,
    category: product.category,
    price: Math.round(Number(product.price_lyd) || 0),
    unit: product.volume ?? '',
    stock: product.in_stock ? 'in_stock' : 'out_of_stock',
    is_active: product.in_stock,
    image_url: product.image_url,
    description: product.description_ar || product.description_en || '',
    updated_at: product.updated_at,
  }
}

function buildCategories(products: Product[]): IntegrationCategory[] {
  const counts = new Map<string, number>()
  for (const product of products) {
    counts.set(product.category, (counts.get(product.category) ?? 0) + 1)
  }
  return (Object.keys(CATEGORY_LABELS) as Product['category'][])
    .filter((id) => (counts.get(id) ?? 0) > 0)
    .map((id) => ({
      ...CATEGORY_LABELS[id],
      product_count: counts.get(id) ?? 0,
    }))
}

export interface FetchFullStoreOptions {
  includeLoyalty?: boolean
}

/**
 * Callable helper for Admin Dashboard / integrators.
 * Validates the provided key against managed keys, then builds a full store JSON bundle.
 */
export async function fetchFullStoreIntegrationData(
  apiKey: string,
  options: FetchFullStoreOptions = {},
): Promise<FullStoreIntegrationData> {
  const key = await findIntegrationKeyByValue(apiKey)
  if (!key) {
    throw new Error('Invalid integration key')
  }
  if (!key.is_active) {
    throw new Error('Integration key is inactive')
  }

  await touchIntegrationKeyUsed(key.id)

  const products = await listProducts()
  const mapped = products.map(mapProduct)
  const categories = buildCategories(products)
  const activeProducts = mapped.filter((p) => p.is_active).length
  const outOfStock = mapped.filter((p) => p.stock === 'out_of_stock').length

  const bundle: FullStoreIntegrationData = {
    store: {
      name: 'المصفاة',
      exported_at: new Date().toISOString(),
    },
    summary: {
      total_products: mapped.length,
      active_products: activeProducts,
      out_of_stock_count: outOfStock,
      categories_count: categories.length,
    },
    categories,
    products: mapped,
  }

  const includeLoyalty =
    options.includeLoyalty ?? key.scope === 'full:read'

  if (includeLoyalty && key.scope === 'full:read') {
    const [settings, codes, ledger] = await Promise.all([
      getLoyaltySettings().catch(() => null),
      listLoyaltyCodes().catch(() => []),
      listLoyaltyLedger().catch(() => []),
    ])

    bundle.loyalty_and_store_data = {
      loyalty_settings: settings
        ? {
            min_redeem_points: settings.min_redeem_points,
            lyd_per_100_points: settings.lyd_per_100_points,
            points_per_10_lyd: settings.points_per_10_lyd,
            is_redemption_enabled: settings.is_redemption_enabled,
            updated_at: settings.updated_at,
          }
        : null,
      loyalty_codes: codes
        .filter((c) => c.is_active)
        .map((c) => ({
          code: c.code,
          bonus_points: c.bonus_points,
          is_single_use: c.is_single_use,
          is_used: c.is_used,
          issued_for_order_ref: c.issued_for_order_ref,
        })),
      loyalty_ledger: ledger.slice(0, 100).map((row) => ({
        order_ref: row.order_ref,
        customer_name: row.customer_name,
        customer_phone: row.customer_phone,
        total_points_earned: row.total_points_earned,
        points_redeemed: row.points_redeemed,
        discount_amount: row.discount_amount,
        status: row.status,
        applied_code: row.applied_code,
        issued_next_code: row.issued_next_code,
        created_at: row.created_at,
      })),
    }
  }

  return bundle
}
