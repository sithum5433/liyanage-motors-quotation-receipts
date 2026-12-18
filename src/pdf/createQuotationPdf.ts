import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import type { QuoteDraft } from '../App'

export const QUOTATION_ROWS_PER_PAGE = 18

export async function createQuotationPdf(data: QuoteDraft) {
  const baseUrl = import.meta.env?.BASE_URL ?? '/'
  const original = await fetch(`${baseUrl}assets/liyanage-motors-letterhead.pdf`)
  if (!original.ok) throw new Error('Letterhead file could not be opened')
  const letterhead = await PDFDocument.load(await original.arrayBuffer())
  const pdf = await PDFDocument.create()
  const templatePages = await pdf.copyPages(letterhead, letterhead.getPageIndices())
  const template = templatePages[0]
  if (!template) throw new Error('The supplied letterhead PDF has no pages.')

  const { width, height } = template.getSize()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)

  const ink = rgb(0.09, 0.19, 0.26)
  const navy = rgb(0.043, 0.31, 0.46)
  const cyan = rgb(0.176, 0.612, 0.722)
  const muted = rgb(0.38, 0.46, 0.51)
  const zebra = rgb(0.96, 0.98, 0.99)
  const rowBorder = rgb(0.85, 0.9, 0.92)

  const margin = 36
  const contentWidth = width - margin * 2
  const pageCount = Math.max(1, Math.ceil(Math.max(data.lines.length, 1) / QUOTATION_ROWS_PER_PAGE))

  const pages = [pdf.addPage(template)]
  for (let i = 1; i < pageCount; i++) {
    const [nextTemplate] = await pdf.copyPages(letterhead, [0])
    pages.push(pdf.addPage(nextTemplate))
  }

  const drawRightText = (
    target: (typeof pages)[number],
    value: string,
    rightX: number,
    y: number,
    size = 9,
    useBold = false,
    color = ink,
  ) => {
    const activeFont = useBold ? bold : font
    const text = safeText(value)
    const textWidth = activeFont.widthOfTextAtSize(text, size)
    target.drawText(text, { x: rightX - textWidth, y, size, font: activeFont, color })
  }

  const grandTotal = data.lines.reduce(
    (sum, line) => sum + Math.max(0, Number(line.qty) || 0) * Math.max(0, Number(line.price) || 0),
    0,
  )

  const dateText = safeText(data.date || '—').slice(0, 16)
  const quoteNoText = safeText(data.quoteNo || '—').slice(0, 16)
  const customerText = safeText(data.customer || '—').slice(0, 28)
  const vehicleNoText = safeText(data.vehicleNo || '—').slice(0, 18)

  const colDescX = margin + 10
  const colQtyRightX = width - 210
  const colUnitRightX = width - 125
  const colTotalRightX = width - margin - 10

  for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
    const page = pages[pageIndex]

    // Fill pre-printed letterhead rounded box fields just above their exact dotted lines
    page.drawText(dateText, { x: 118, y: height - 196, size: 9, font: bold, color: ink })
    page.drawText(quoteNoText, { x: 500, y: height - 196, size: 9, font: bold, color: ink })
    page.drawText(customerText, { x: 164, y: height - 222, size: 9, font: bold, color: ink })
    page.drawText(vehicleNoText, { x: 456, y: height - 222, size: 9, font: bold, color: ink })

    // Clean white body surface below the rounded info box and above the bottom footer banner
    const bodyBottom = 88
    const bodyTop = height - 246
    page.drawRectangle({
      x: 24,
      y: bodyBottom,
      width: width - 48,
      height: bodyTop - bodyBottom,
      color: rgb(1, 1, 1),
    })

    // Quotation title & vehicle/chassis metadata bar
    const titleY = bodyTop - 18
    page.drawText(pageIndex === 0 ? 'QUOTATION' : 'QUOTATION (CONTINUED)', {
      x: margin,
      y: titleY,
      size: 13,
      font: bold,
      color: navy,
    })

    const metaParts: string[] = []
    if (data.vehicle) metaParts.push(`Vehicle: ${safeText(data.vehicle)}`)
    if (data.chassis) metaParts.push(`Chassis: ${safeText(data.chassis)}`)
    if (pageCount > 1) metaParts.push(`Page ${pageIndex + 1} of ${pageCount}`)
    if (metaParts.length > 0) {
      drawRightText(page, metaParts.join('   |   '), width - margin, titleY + 2, 8.5, false, muted)
    }

    page.drawLine({
      start: { x: margin, y: titleY - 8 },
      end: { x: width - margin, y: titleY - 8 },
      thickness: 1.5,
      color: cyan,
    })

    // Table header
    const headerY = titleY - 30
    page.drawRectangle({
      x: margin,
      y: headerY - 6,
      width: contentWidth,
      height: 21,
      color: navy,
    })
    page.drawText('DESCRIPTION', { x: colDescX, y: headerY, size: 8, font: bold, color: rgb(1, 1, 1) })
    drawRightText(page, 'QTY', colQtyRightX, headerY, 8, true, rgb(1, 1, 1))
    drawRightText(page, 'UNIT (LKR)', colUnitRightX, headerY, 8, true, rgb(1, 1, 1))
    drawRightText(page, 'TOTAL (LKR)', colTotalRightX, headerY, 8, true, rgb(1, 1, 1))

    // Table rows
    const start = pageIndex * QUOTATION_ROWS_PER_PAGE
    const rows = data.lines.slice(start, start + QUOTATION_ROWS_PER_PAGE)
    let y = headerY - 24

    rows.forEach((line, rowIdx) => {
      const qty = Math.max(0, Number(line.qty) || 0)
      const unitPrice = Math.max(0, Number(line.price) || 0)
      const amount = qty * unitPrice

      if (rowIdx % 2 === 1) {
        page.drawRectangle({
          x: margin,
          y: y - 6,
          width: contentWidth,
          height: 20,
          color: zebra,
        })
      }

      const description = safeText(line.description || '—').slice(0, 62)
      page.drawText(description, { x: colDescX, y, size: 9, font, color: ink })
      drawRightText(page, String(qty), colQtyRightX, y, 9, false, ink)
      drawRightText(
        page,
        unitPrice.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        colUnitRightX,
        y,
        9,
        false,
        ink,
      )
      drawRightText(
        page,
        amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        colTotalRightX,
        y,
        9,
        true,
        ink,
      )

      page.drawLine({
        start: { x: margin, y: y - 6 },
        end: { x: width - margin, y: y - 6 },
        thickness: 0.4,
        color: rowBorder,
      })

      y -= 21
    })

    // Grand total box on the last page
    if (pageIndex === pages.length - 1) {
      const totalBoxY = Math.max(bodyBottom + 18, y - 26)
      const boxWidth = 225
      const boxX = width - margin - boxWidth

      page.drawRectangle({
        x: boxX,
        y: totalBoxY,
        width: boxWidth,
        height: 28,
        color: zebra,
        borderColor: navy,
        borderWidth: 1,
      })
      page.drawText('TOTAL (LKR)', { x: boxX + 12, y: totalBoxY + 9, size: 9.5, font: bold, color: navy })
      drawRightText(
        page,
        `LKR ${grandTotal.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        width - margin - 10,
        totalBoxY + 9,
        10.5,
        true,
        navy,
      )

      page.drawText('Prices are in Sri Lankan Rupees (LKR). Thank you for choosing Liyanage Motors.', {
        x: margin,
        y: totalBoxY + 9,
        size: 8,
        font,
        color: muted,
      })
    }
  }

  return pdf.save()
}

function safeText(value: string) {
  // Standard PDF fonts are WinAnsi. Replace unsupported characters without affecting stored data.
  return value.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ')
}
