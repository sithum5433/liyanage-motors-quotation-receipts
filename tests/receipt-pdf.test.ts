import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { createReceiptPdf } from '../src/pdf/createReceiptPdf'
import type { Receipt } from '../src/models/receipt'

describe('individual receipt PDF', () => {
  it('creates a separate one-page PDF for a customer vehicle payment', async () => {
    const receipt: Receipt = {
      id: 'test-1', receiptNo: 'RCP-2026-0001', customer: 'Nimal Perera', seller: 'Liyanage Motors',
      vehicle: 'Honda Dio', registration: 'WP CBA-4821', chassis: 'CHASSIS-1',
      amount: 50000, date: '2026-12-18', method: 'Bank transfer', reference: 'TRX-1', balance: 450000,
    }
    const result = await PDFDocument.load(await createReceiptPdf(receipt))
    expect(result.getPageCount()).toBe(1)
  })
})
