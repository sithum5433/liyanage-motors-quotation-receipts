import { readFile } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { createQuotationPdf } from '../src/pdf/createQuotationPdf'

describe('letterhead quotation PDF', () => {
  it('uses the supplied letterhead PDF as its page template', async () => {
    const source = new Uint8Array(await readFile('Liyanage Motors Letterhead.pdf'))
    vi.stubGlobal('fetch', vi.fn(async () => new Response(source, { status: 200 })))
    try {
      const output = await createQuotationPdf({
        customer: 'Demo Customer',
        vehicle: 'Honda Dio',
        vehicleNo: 'WP CBA-4821',
        chassis: '',
        quoteNo: 'QT-2026-0418',
        date: '2026-12-18',
        lines: [{ description: 'Oil filter', qty: 1, price: 750 }],
      })
      const result = await PDFDocument.load(output)
      const original = await PDFDocument.load(source)
      expect(result.getPageCount()).toBe(1)
      expect(result.getPage(0).getWidth()).toBe(original.getPage(0).getWidth())
      expect(result.getPage(0).getHeight()).toBe(original.getPage(0).getHeight())
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
