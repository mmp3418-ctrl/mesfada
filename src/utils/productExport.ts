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

function statusLabel(inStock: boolean, locale: 'ar' | 'en') {
  if (locale === 'ar') return inStock ? 'نشط' : 'غير نشط'
  return inStock ? 'Active' : 'Inactive'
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

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export async function exportProductsToExcel(
  products: Product[],
  locale: 'ar' | 'en' = 'ar',
): Promise<void> {
  const XLSX = await import('xlsx')

  const rows = products.map((p) => ({
    الرمز: p.sku,
    'اسم المنتج': p.name_ar || p.name_en,
    الفئة: categoryLabel(p.category, 'ar'),
    السعر: Math.round(Number(p.price_lyd) || 0),
    الوحدة: p.volume ?? '',
    المخزون: availabilityLabel(p.in_stock, 'ar'),
    الحالة: statusLabel(p.in_stock, 'ar'),
    الوصف: p.description_ar || p.description_en || '',
  }))

  const sheet = XLSX.utils.json_to_sheet(rows)
  ;(sheet as Record<string, unknown>)['!dir'] = 'rtl'
  sheet['!cols'] = [
    { wch: 14 },
    { wch: 28 },
    { wch: 12 },
    { wch: 10 },
    { wch: 10 },
    { wch: 12 },
    { wch: 10 },
    { wch: 42 },
  ]

  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'المنتجات')
  const buffer = XLSX.write(book, { bookType: 'xlsx', type: 'array' })
  downloadBlob(
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `almasfah-products-${stamp()}.xlsx`,
  )
  void locale
}

export async function exportProductsToPdf(
  products: Product[],
  locale: 'ar' | 'en' = 'ar',
): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ])

  const dateLabel = new Intl.DateTimeFormat('ar-LY', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date())

  const host = document.createElement('div')
  host.style.cssText =
    'position:fixed;left:-10000px;top:0;width:1100px;background:#ffffff;color:#111111;padding:28px;font-family:Cairo,IBM Plex Sans Arabic,Tahoma,sans-serif;'
  host.setAttribute('dir', 'rtl')
  host.lang = 'ar'

  const rowsHtml = products
    .map((p, index) => {
      return `<tr>
        <td style="padding:9px 8px;border:1px solid #c8c8c8;font-size:12px;text-align:center;">${index + 1}</td>
        <td style="padding:9px 8px;border:1px solid #c8c8c8;font-size:12px;direction:ltr;text-align:left;">${escapeHtml(p.sku)}</td>
        <td style="padding:9px 8px;border:1px solid #c8c8c8;font-size:12px;">${escapeHtml(p.name_ar || p.name_en)}</td>
        <td style="padding:9px 8px;border:1px solid #c8c8c8;font-size:12px;">${escapeHtml(categoryLabel(p.category, 'ar'))}</td>
        <td style="padding:9px 8px;border:1px solid #c8c8c8;font-size:12px;font-variant-numeric:tabular-nums;">${escapeHtml(formatLyd(Math.round(Number(p.price_lyd) || 0), 'ar'))}</td>
        <td style="padding:9px 8px;border:1px solid #c8c8c8;font-size:12px;">${escapeHtml(availabilityLabel(p.in_stock, 'ar'))}</td>
        <td style="padding:9px 8px;border:1px solid #c8c8c8;font-size:12px;">${escapeHtml(statusLabel(p.in_stock, 'ar'))}</td>
      </tr>`
    })
    .join('')

  host.innerHTML = `
    <div style="border-top:5px solid #FF6A00;padding-top:14px;">
      <div style="display:flex;justify-content:space-between;gap:16px;align-items:flex-start;margin-bottom:18px;">
        <div>
          <h1 style="margin:0;font-size:26px;line-height:1.35;color:#111111;font-weight:800;">المصفاة — تقرير المنتجات</h1>
          <p style="margin:8px 0 0;font-size:13px;color:#5c5c5c;line-height:1.6;">تاريخ التصدير: ${escapeHtml(dateLabel)}</p>
          <p style="margin:4px 0 0;font-size:13px;color:#5c5c5c;line-height:1.6;">إجمالي المنتجات: <strong>${products.length}</strong></p>
        </div>
        <div style="text-align:left;">
          <p style="margin:0;font-size:18px;font-weight:800;color:#FF6A00;">Al-Masfah</p>
          <p style="margin:4px 0 0;font-size:12px;color:#333333;">لوحة التحكم</p>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;table-layout:fixed;">
        <thead>
          <tr style="background:#111111;color:#ffffff;">
            <th style="padding:10px 8px;font-size:12px;width:42px;">#</th>
            <th style="padding:10px 8px;font-size:12px;width:110px;">الرمز</th>
            <th style="padding:10px 8px;font-size:12px;">المنتج</th>
            <th style="padding:10px 8px;font-size:12px;width:90px;">الفئة</th>
            <th style="padding:10px 8px;font-size:12px;width:100px;">السعر</th>
            <th style="padding:10px 8px;font-size:12px;width:90px;">المخزون</th>
            <th style="padding:10px 8px;font-size:12px;width:90px;">الحالة</th>
          </tr>
        </thead>
        <tbody>
          ${
            rowsHtml ||
            `<tr><td colspan="7" style="padding:18px;border:1px solid #c8c8c8;text-align:center;">لا توجد منتجات</td></tr>`
          }
        </tbody>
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

    const imgData = canvas.toDataURL('image/jpeg', 0.96)
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const margin = 22
    const usableWidth = pageWidth - margin * 2
    const imgHeight = (canvas.height * usableWidth) / canvas.width

    let heightLeft = imgHeight
    let position = margin

    pdf.addImage(imgData, 'JPEG', margin, position, usableWidth, imgHeight)
    heightLeft -= pageHeight - margin * 2

    while (heightLeft > 12) {
      position = margin - (imgHeight - heightLeft)
      pdf.addPage()
      pdf.addImage(imgData, 'JPEG', margin, position, usableWidth, imgHeight)
      heightLeft -= pageHeight - margin * 2
    }

    pdf.save(`almasfah-products-${stamp()}.pdf`)
  } finally {
    host.remove()
  }

  void locale
}

export function downloadJsonFile(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  downloadBlob(blob, filename)
}
