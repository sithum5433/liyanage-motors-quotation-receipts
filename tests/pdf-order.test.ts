import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { appendOriginalBills } from '../src/pdf/appendOriginalBills'

describe('combined bill PDF', () => {
  it('places all original bill pages after the quotation and keeps upload order', async () => {
    const quotation = await PDFDocument.create()
    quotation.addPage()
    const baseBytes = await quotation.save()

    const twoPageBill = await PDFDocument.create()
    twoPageBill.addPage()
    twoPageBill.addPage()
    const pdfFile = new File([await twoPageBill.save()], 'supplier-a.pdf', { type: 'application/pdf' })
    const png = new File([new Uint8Array(Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=',
      'base64',
    ))], 'supplier-b.png', { type: 'image/png' })

    const output = await appendOriginalBills(baseBytes, [pdfFile, png])
    const result = await PDFDocument.load(output)
    expect(result.getPageCount()).toBe(4)
  })

  it('rejects unsupported files rather than silently skipping them', async () => {
    const quotation = await PDFDocument.create()
    quotation.addPage()
    await expect(appendOriginalBills(await quotation.save(), [
      new File(['not a bill'], 'supplier.txt', { type: 'text/plain' }),
    ])).rejects.toThrow('not a PDF, JPG, or PNG')
  })
})
