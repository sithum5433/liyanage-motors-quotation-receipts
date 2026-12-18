import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { createReceiptBookPdf } from '../src/pdf/createReceiptBookPdf'
import type { Receipt } from '../src/models/receipt'

function makeReceipt(index: number): Receipt {
  return {
    id: `id-${index}`,
    receiptNo: `RCP-2026-${String(index).padStart(4, '0')}`,
    customer: `Customer ${index}`,
    seller: 'Liyanage Motors',
    vehicle: 'Honda Dio',
    registration: `WP CBA-${1000 + index}`,
    chassis: `CH-${index}`,
    amount: 25000 + index * 1000,
    date: '2026-12-18',
    method: 'Cash',
    reference: `REF-${index}`,
    balance: 150000,
  }
}

describe('vehicle receipt book PDF export', () => {
  it('exports a 1-page landscape PDF for a small set of receipts', async () => {
    const bytes = await createReceiptBookPdf([makeReceipt(1), makeReceipt(2)])
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(1)
    expect(doc.getPage(0).getWidth()).toBeGreaterThan(doc.getPage(0).getHeight())
  })

  it('paginates cleanly when there are more receipts than fit on one page', async () => {
    const many = Array.from({ length: 15 }, (_, i) => makeReceipt(i + 1))
    const bytes = await createReceiptBookPdf(many)
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(2)
  })
})
