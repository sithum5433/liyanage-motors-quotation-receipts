import { PDFDocument } from 'pdf-lib'

export async function appendOriginalBills(baseBytes: Uint8Array, files: File[]) {
  const combined = await PDFDocument.load(baseBytes)
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const type = billType(file)
    try {
      if (type === 'pdf') {
        const source = await PDFDocument.load(bytes, { ignoreEncryption: false })
        const pages = await combined.copyPages(source, source.getPageIndices())
        pages.forEach(page => combined.addPage(page))
      } else {
        const image = type === 'png' ? await combined.embedPng(bytes) : await combined.embedJpg(bytes)
        const page = combined.addPage([595.28, 841.89])
        const margin = 30
        const scale = Math.min((page.getWidth() - margin * 2) / image.width, (page.getHeight() - margin * 2) / image.height)
        const width = image.width * scale
        const height = image.height * scale
        page.drawImage(image, { x: (page.getWidth() - width) / 2, y: (page.getHeight() - height) / 2, width, height })
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'unsupported or unreadable file'
      throw new Error(`Could not append "${file.name}": ${message}`)
    }
  }
  return combined.save()
}

export async function getBillPageCount(file: File): Promise<number> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = billType(file)
  try {
    if (type === 'pdf') {
      const pdf = await PDFDocument.load(bytes)
      return pdf.getPageCount()
    }
    if (type === 'jpg') await PDFDocument.create().then(pdf => pdf.embedJpg(bytes))
    else await PDFDocument.create().then(pdf => pdf.embedPng(bytes))
    return 1
  } catch (error) {
    const message = error instanceof Error ? error.message : 'file could not be read'
    throw new Error(`${file.name}: ${message}`)
  }
}

function billType(file: File): 'pdf' | 'jpg' | 'png' {
  const extension = file.name.split('.').pop()?.toLowerCase()
  const type = file.type.toLowerCase()
  if (type === 'application/pdf' || extension === 'pdf') return 'pdf'
  if (type === 'image/png' || extension === 'png') return 'png'
  if (type === 'image/jpeg' || extension === 'jpg' || extension === 'jpeg') return 'jpg'
  throw new Error(`"${file.name}" is not a PDF, JPG, or PNG file.`)
}
