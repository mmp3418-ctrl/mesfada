import type { Product } from '@/types/database'
import { formatLyd } from '@/utils/money'

function categoryLabel(category: Product['category'], locale: 'ar' | 'en') {
  const map = {
    oils: { ar: 'زيوت', en: 'Oils' },
    filters: { ar: 'فلاتر', en: 'Filters' },
    fluids: { ar: 'سوائل', en: 'Fluids' },
    services: { ar: 'خدمات', en: 'Services' },
  } as const
  return map[category][locale]
}

function availabilityLabel(inStock: boolean, locale: 'ar' | 'en') {
  if (locale === 'ar') return inStock ? 'متوفر' : 'غير متوفر'
  return inStock ? 'In stock' : 'Out of stock'
}

function stamp(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export async function exportProductsToExcel(
  products: Product[],
  locale: 'ar' | 'en',
): Promise<void> {
  const XLSX = await import('xlsx')

  const rows = products.map((p) => ({
    SKU: p.sku,
    'Name AR': p.name_ar,
    'Name EN': p.name_en,
    Category: categoryLabel(p.category, locale),
    'Price (LYD)': Math.round(Number(p.price_lyd) || 0),
    Unit: p.volume ?? '',
    Status: availabilityLabel(p.in_stock, locale),
    Brand: p.brand,
    Description: locale === 'ar' ? p.description_ar : p.description_en,
  }))

  const sheet = XLSX.utils.json_to_sheet(rows)
  sheet['!cols'] = [
    { wch: 16 },
    { wch: 28 },
    { wch: 28 },
    { wch: 12 },
    { wch: 12 },
    { wch: 10 },
    { wch: 12 },
    { wch: 14 },
    { wch: 40 },
  ]

  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Products')
  const buffer = XLSX.write(book, { bookType: 'xlsx', type: 'array' })
  downloadBlob(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `almasfah-products-${stamp()}.xlsx`,
  )
}

export async function exportProductsToPdf(
  products: Product[],
  locale: 'ar' | 'en',
): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ])

  const isAr = locale === 'ar'
  const title = isAr ? 'قائمة منتجات المصفاة' : 'Al-Masfah Products Catalog'
  const dateLabel = new Intl.DateTimeFormat(isAr ? 'ar-LY' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date())

  const host = document.createElement('div')
  host.style.cssText =
    'position:fixed;left:-10000px;top:0;width:920px;background:#ffffff;color:#111111;padding:28px;font-family:Cairo,IBM Plex Sans Arabic,Plus Jakarta Sans,sans-serif;'
  host.setAttribute('dir', isAr ? 'rtl' : 'ltr')
  host.lang = locale

  const rowsHtml = products
    .map((p, index) => {
      const name = isAr ? p.name_ar : p.name_en
      const desc = (isAr ? p.description_ar : p.description_en) || '—'
      return `<tr>
        <td style="padding:8px;border:1px solid #d0d0d0;font-size:11px;">${index + 1}</td>
        <td style="padding:8px;border:1px solid #d0d0d0;font-size:11px;direction:ltr;text-align:left;">${escapeHtml(p.sku)}</td>
        <td style="padding:8px;border:1px solid #d0d0d0;font-size:11px;">${escapeHtml(name)}</td>
        <td style="padding:8px;border:1px solid #d0d0d0;font-size:11px;">${escapeHtml(categoryLabel(p.category, locale))}</td>
        <td style="padding:8px;border:1px solid #d0d0d0;font-size:11px;font-variant-numeric:tabular-nums;">${escapeHtml(formatLyd(Math.round(Number(p.price_lyd) || 0), locale))}</td>
        <td style="padding:8px;border:1px solid #d0d0d0;font-size:11px;direction:ltr;text-align:left;">${escapeHtml(p.volume ?? '—')}</td>
        <td style="padding:8px;border:1px solid #d0d0d0;font-size:11px;">${escapeHtml(availabilityLabel(p.in_stock, locale))}</td>
        <td style="padding:8px;border:1px solid #d0d0d0;font-size:10px;">${escapeHtml(desc)}</td>
      </tr>`
    })
    .join('')

  host.innerHTML = `
    <div style="border-top:4px solid #FF6A00;padding-top:12px;">
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:18px;">
        <div>
          <h1 style="margin:0;font-size:22px;color:#111111;">${escapeHtml(title)}</h1>
          <p style="margin:6px 0 0;font-size:12px;color:#5c5c5c;">${escapeHtml(dateLabel)}</p>
        </div>
        <div style="text-align:${isAr ? 'left' : 'right'};">
          <p style="margin:0;font-size:16px;font-weight:800;color:#FF6A00;">المصفاة</p>
          <p style="margin:4px 0 0;font-size:11px;color:#333333;">Al-Masfah</p>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr style="background:#111111;color:#ffffff;">
            <th style="padding:8px;font-size:11px;text-align:start;">#</th>
            <th style="padding:8px;font-size:11px;text-align:start;">SKU</th>
            <th style="padding:8px;font-size:11px;text-align:start;">${isAr ? 'الاسم' : 'Name'}</th>
            <th style="padding:8px;font-size:11px;text-align:start;">${isAr ? 'التصنيف' : 'Category'}</th>
            <th style="padding:8px;font-size:11px;text-align:start;">${isAr ? 'السعر' : 'Price'}</th>
            <th style="padding:8px;font-size:11px;text-align:start;">${isAr ? 'الوحدة' : 'Unit'}</th>
            <th style="padding:8px;font-size:11px;text-align:start;">${isAr ? 'الحالة' : 'Status'}</th>
            <th style="padding:8px;font-size:11px;text-align:start;">${isAr ? 'الوصف' : 'Description'}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml || `<tr><td colspan="8" style="padding:16px;border:1px solid #d0d0d0;text-align:center;">${isAr ? 'لا توجد منتجات' : 'No products'}</td></tr>`}</tbody>
      </table>
    </div>
  `

  document.body.appendChild(host)

  try {
    const canvas = await html2canvas(host, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
    })

    const imgData = canvas.toDataURL('image/jpeg', 0.95)
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const margin = 24
    const usableWidth = pageWidth - margin * 2
    const imgHeight = (canvas.height * usableWidth) / canvas.width

    let heightLeft = imgHeight
    let position = margin

    pdf.addImage(imgData, 'JPEG', margin, position, usableWidth, imgHeight)
    heightLeft -= pageHeight - margin * 2

    while (heightLeft > 0) {
      position = margin - (imgHeight - heightLeft)
      pdf.addPage()
      pdf.addImage(imgData, 'JPEG', margin, position, usableWidth, imgHeight)
      heightLeft -= pageHeight - margin * 2
    }

    pdf.save(`almasfah-products-${stamp()}.pdf`)
  } finally {
    host.remove()
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
