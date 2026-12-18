import type { Receipt } from '../models/receipt'
export const exportBackup = (receipts: Receipt[]) => {
  const payload = { version: 1, exportedAt: new Date().toISOString(), receipts }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `liyanage-motors-receipts-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function validateBackup(value: unknown): Receipt[] {
  if (!value || typeof value !== 'object') throw new Error('Invalid backup file')
  const data = value as { version?: number; receipts?: unknown[] }
  if (data.version !== 1 || !Array.isArray(data.receipts)) throw new Error('Unsupported backup format')
  const seen = new Set<string>()
  return data.receipts.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`Receipt ${index + 1} is invalid.`)
    const receipt = item as Partial<Receipt>
    const textFields: (keyof Receipt)[] = ['id', 'receiptNo', 'customer', 'seller', 'vehicle', 'registration', 'chassis', 'date', 'method', 'reference']
    for (const field of textFields) {
      if (typeof receipt[field] !== 'string' || (field !== 'reference' && !receipt[field]?.trim())) {
        throw new Error(`Receipt ${index + 1} has an invalid ${field} field.`)
      }
    }
    if (!Number.isFinite(receipt.amount) || (receipt.amount ?? 0) <= 0 ||
      !Number.isFinite(receipt.balance) || (receipt.balance ?? -1) < 0) {
      throw new Error(`Receipt ${index + 1} has an invalid amount or balance.`)
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(receipt.date ?? '')) throw new Error(`Receipt ${index + 1} has an invalid date.`)
    if (seen.has(receipt.id as string)) throw new Error(`Duplicate receipt id in backup: ${receipt.id}.`)
    seen.add(receipt.id as string)
    return receipt as Receipt
  })
}
