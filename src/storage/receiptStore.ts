import { openDB } from 'idb'
import type { Receipt } from '../models/receipt'

const dbPromise = openDB('liyanage-motors', 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('receipts')) db.createObjectStore('receipts', { keyPath: 'id' })
  },
})

export async function listReceipts() {
  const db = await dbPromise
  return await db.getAll('receipts') as Receipt[]
}

export async function saveReceipt(receipt: Receipt) {
  const db = await dbPromise
  await db.put('receipts', receipt)
}

export async function clearAndRestore(receipts: Receipt[]) {
  const db = await dbPromise
  const tx = db.transaction('receipts', 'readwrite')
  const store = tx.objectStore('receipts')
  await store.clear()
  for (const receipt of receipts) await store.put(receipt)
  await tx.done
}
