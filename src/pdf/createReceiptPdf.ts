import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import type { Receipt } from '../models/receipt'
import { formatLkr } from '../utils/formatLkr'

export async function createReceiptPdf(r: Receipt) {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([595, 842])
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const navy = rgb(0.043, 0.31, 0.46)
  const cyan = rgb(0.176, 0.612, 0.722)
  const ink = rgb(0.09, 0.19, 0.26)
  page.drawRectangle({ x: 0, y: 762, width: 595, height: 80, color: navy })
  page.drawRectangle({ x: 0, y: 758, width: 595, height: 4, color: cyan })
  page.drawRectangle({ x: 42, y: 779, width: 44, height: 44, borderColor: cyan, borderWidth: 1.3 })
  page.drawText('LM', { x: 52, y: 794, size: 15, font: bold, color: rgb(1, 1, 1) })
  page.drawText('LIYANAGE MOTORS', { x: 101, y: 804, size: 19, font: bold, color: rgb(1, 1, 1) })
  page.drawText('CUSTOMER VEHICLE PAYMENT RECEIPT', { x: 102, y: 785, size: 9, font, color: rgb(0.84, 0.93, 0.96) })

  page.drawText(safeText(r.receiptNo), { x: 42, y: 720, size: 14, font: bold, color: navy })
  page.drawText(`Date: ${safeText(r.date)}`, { x: 430, y: 722, size: 10, font, color: ink })
  page.drawRectangle({ x: 42, y: 643, width: 511, height: 56, color: rgb(0.94, 0.975, 0.98) })
  page.drawText('AMOUNT RECEIVED', { x: 58, y: 679, size: 8, font: bold, color: rgb(0.38, 0.46, 0.51) })
  page.drawText(formatLkr(r.amount), { x: 58, y: 656, size: 18, font: bold, color: navy })

  const fields: [string, string][] = [
    ['Received from', r.customer],
    ['Seller', r.seller],
    ['Vehicle', r.vehicle],
    ['Registration', r.registration],
    ['Chassis', r.chassis],
    ['Payment method', r.method],
    ['Reference', r.reference || '—'],
    ['Balance after payment', formatLkr(r.balance)],
  ]
  let y = 614
  for (const [label, value] of fields) {
    page.drawText(label.toUpperCase(), { x: 48, y, size: 7, font: bold, color: rgb(0.38, 0.46, 0.51) })
    const text = safeText(value).slice(0, 75)
    page.drawText(text || '—', { x: 48, y: y - 16, size: 11, font, color: ink, maxWidth: 495 })
    page.drawLine({ start: { x: 48, y: y - 25 }, end: { x: 547, y: y - 25 }, thickness: 0.5, color: rgb(0.79, 0.85, 0.88) })
    y -= 48
  }
  page.drawText('Payment received toward the vehicle stated above. Thank you.', {
    x: 48, y: 174, size: 9, font, color: navy, maxWidth: 495,
  })
  page.drawLine({ start: { x: 48, y: 155 }, end: { x: 547, y: 155 }, thickness: 2, color: cyan })
  page.drawText('LIYANAGE MOTORS · Customer copy', { x: 48, y: 136, size: 8, font, color: rgb(0.38, 0.46, 0.51) })
  return pdf.save()
}

function safeText(value: string) {
  return value.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ')
}
