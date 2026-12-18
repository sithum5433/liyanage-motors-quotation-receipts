import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import type { Receipt } from '../models/receipt'
import { formatLkr } from '../utils/formatLkr'

const PAGE_WIDTH = 842
const PAGE_HEIGHT = 595
const MARGIN = 36

export async function createReceiptBookPdf(receipts: Receipt[]) {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)

  const navy = rgb(0.043, 0.31, 0.46)
  const cyan = rgb(0.176, 0.612, 0.722)
  const ink = rgb(0.09, 0.19, 0.26)
  const muted = rgb(0.38, 0.46, 0.51)
  const border = rgb(0.82, 0.88, 0.91)
  const zebra = rgb(0.96, 0.98, 0.99)

  const totalReceived = receipts.reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
  const totalBalance = receipts.reduce((sum, r) => sum + (Number(r.balance) || 0), 0)
  const exportDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10)

  const rowsPerFirstPage = 11
  const rowsPerNextPage = 14
  const remaining = Math.max(0, receipts.length - rowsPerFirstPage)
  const totalPages = receipts.length === 0 ? 1 : 1 + Math.ceil(remaining / rowsPerNextPage)

  const drawHeader = (page: ReturnType<typeof pdf.addPage>, isFirstPage: boolean) => {
    page.drawRectangle({ x: 0, y: PAGE_HEIGHT - 64, width: PAGE_WIDTH, height: 64, color: navy })
    page.drawRectangle({ x: 0, y: PAGE_HEIGHT - 68, width: PAGE_WIDTH, height: 4, color: cyan })
    page.drawRectangle({ x: MARGIN, y: PAGE_HEIGHT - 50, width: 34, height: 34, borderColor: cyan, borderWidth: 1.2 })
    page.drawText('LM', { x: MARGIN + 8, y: PAGE_HEIGHT - 38, size: 12, font: bold, color: rgb(1, 1, 1) })
    page.drawText('LIYANAGE MOTORS', { x: MARGIN + 46, y: PAGE_HEIGHT - 31, size: 15, font: bold, color: rgb(1, 1, 1) })
    page.drawText('VEHICLE RECEIPT BOOK · CUSTOMER PAYMENT REGISTER', {
      x: MARGIN + 46,
      y: PAGE_HEIGHT - 46,
      size: 8,
      font,
      color: rgb(0.84, 0.93, 0.96),
    })
    page.drawText(`Exported: ${exportDate}`, { x: PAGE_WIDTH - 165, y: PAGE_HEIGHT - 31, size: 9, font: bold, color: rgb(1, 1, 1) })
    page.drawText(`Total records: ${receipts.length}`, {
      x: PAGE_WIDTH - 165,
      y: PAGE_HEIGHT - 45,
      size: 8.5,
      font,
      color: rgb(0.84, 0.93, 0.96),
    })

    if (isFirstPage) {
      const boxY = PAGE_HEIGHT - 122
      const boxW = (PAGE_WIDTH - MARGIN * 2 - 24) / 3
      const cards: [string, string][] = [
        ['SAVED RECEIPTS', `${receipts.length} record${receipts.length === 1 ? '' : 's'}`],
        ['TOTAL RECEIVED', formatLkr(totalReceived)],
        ['TOTAL BALANCE DUE', formatLkr(totalBalance)],
      ]
      cards.forEach(([label, value], idx) => {
        const x = MARGIN + idx * (boxW + 12)
        page.drawRectangle({ x, y: boxY, width: boxW, height: 42, color: zebra, borderColor: border, borderWidth: 0.75 })
        page.drawText(label, { x: x + 12, y: boxY + 26, size: 7, font: bold, color: muted })
        page.drawText(value, { x: x + 12, y: boxY + 10, size: 12, font: bold, color: navy })
      })
    }
  }

  const col = {
    receiptNo: MARGIN + 8,
    date: MARGIN + 102,
    customer: MARGIN + 172,
    vehicle: MARGIN + 332,
    method: MARGIN + 498,
    amount: PAGE_WIDTH - MARGIN - 115,
    balance: PAGE_WIDTH - MARGIN - 8,
  }

  const drawRightText = (
    page: ReturnType<typeof pdf.addPage>,
    value: string,
    rightX: number,
    y: number,
    size: number,
    useBold = false,
    color = ink,
  ) => {
    const activeFont = useBold ? bold : font
    const text = safeText(value)
    const width = activeFont.widthOfTextAtSize(text, size)
    page.drawText(text, { x: rightX - width, y, size, font: activeFont, color })
  }

  const drawTableHeader = (page: ReturnType<typeof pdf.addPage>, y: number) => {
    page.drawRectangle({ x: MARGIN, y: y - 7, width: PAGE_WIDTH - MARGIN * 2, height: 22, color: navy })
    page.drawText('RECEIPT NO', { x: col.receiptNo, y, size: 7.5, font: bold, color: rgb(1, 1, 1) })
    page.drawText('DATE', { x: col.date, y, size: 7.5, font: bold, color: rgb(1, 1, 1) })
    page.drawText('CUSTOMER / SELLER', { x: col.customer, y, size: 7.5, font: bold, color: rgb(1, 1, 1) })
    page.drawText('VEHICLE / REG / CHASSIS', { x: col.vehicle, y, size: 7.5, font: bold, color: rgb(1, 1, 1) })
    page.drawText('METHOD / REF', { x: col.method, y, size: 7.5, font: bold, color: rgb(1, 1, 1) })
    drawRightText(page, 'RECEIVED', col.amount, y, 7.5, true, rgb(1, 1, 1))
    drawRightText(page, 'BALANCE', col.balance, y, 7.5, true, rgb(1, 1, 1))
  }

  let cursor = 0
  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT])
    const isFirst = pageIdx === 0
    drawHeader(page, isFirst)

    const tableTopY = isFirst ? PAGE_HEIGHT - 150 : PAGE_HEIGHT - 96
    drawTableHeader(page, tableTopY)

    const limit = isFirst ? rowsPerFirstPage : rowsPerNextPage
    const slice = receipts.slice(cursor, cursor + limit)
    cursor += slice.length

    let y = tableTopY - 26
    if (slice.length === 0 && isFirst) {
      page.drawText('No customer vehicle payment receipts recorded.', { x: MARGIN + 8, y, size: 10, font, color: muted })
    } else {
      slice.forEach((r, rowIndex) => {
        if (rowIndex % 2 === 1) {
          page.drawRectangle({ x: MARGIN, y: y - 13, width: PAGE_WIDTH - MARGIN * 2, height: 29, color: zebra })
        }
        page.drawText(safeText(r.receiptNo).slice(0, 16), { x: col.receiptNo, y, size: 8.5, font: bold, color: navy })
        page.drawText(safeText(r.date).slice(0, 12), { x: col.date, y, size: 8.5, font, color: ink })

        page.drawText(safeText(r.customer || '—').slice(0, 28), { x: col.customer, y, size: 8.5, font: bold, color: ink })
        page.drawText(safeText(`Seller: ${r.seller || '—'}`).slice(0, 30), { x: col.customer, y: y - 10, size: 7.2, font, color: muted })

        page.drawText(safeText(r.vehicle || '—').slice(0, 28), { x: col.vehicle, y, size: 8.5, font, color: ink })
        const regChassis = [r.registration, r.chassis].filter(Boolean).join(' · ') || '—'
        page.drawText(safeText(regChassis).slice(0, 32), { x: col.vehicle, y: y - 10, size: 7.2, font, color: muted })

        page.drawText(safeText(r.method || '—').slice(0, 18), { x: col.method, y, size: 8.5, font, color: ink })
        page.drawText(safeText(r.reference || '—').slice(0, 20), { x: col.method, y: y - 10, size: 7.2, font, color: muted })

        drawRightText(page, formatLkr(r.amount, false), col.amount, y, 8.5, true, navy)
        drawRightText(page, formatLkr(r.balance, false), col.balance, y, 8.5, false, ink)

        page.drawLine({
          start: { x: MARGIN, y: y - 14 },
          end: { x: PAGE_WIDTH - MARGIN, y: y - 14 },
          thickness: 0.4,
          color: border,
        })
        y -= 30
      })
    }

    page.drawLine({ start: { x: MARGIN, y: 36 }, end: { x: PAGE_WIDTH - MARGIN, y: 36 }, thickness: 1, color: cyan })
    page.drawText('LIYANAGE MOTORS · Vehicle Payment Receipt Book (All amounts in LKR)', {
      x: MARGIN,
      y: 22,
      size: 7.5,
      font,
      color: muted,
    })
    drawRightText(page, `Page ${pageIdx + 1} of ${totalPages}`, PAGE_WIDTH - MARGIN, 22, 7.5, false, muted)
  }

  return pdf.save()
}

function safeText(value: string) {
  return value.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ')
}
