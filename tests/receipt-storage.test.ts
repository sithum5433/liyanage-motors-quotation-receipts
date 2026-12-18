import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { clearAndRestore, listReceipts, saveReceipt } from '../src/storage/receiptStore'
import type { Receipt } from '../src/models/receipt'

const receipt: Receipt = {
  id: 'test-1', receiptNo: 'RCP-2026-0001', customer: 'Test Customer', seller: 'Liyanage Motors',
  vehicle: 'Honda Dio', registration: 'WP CBA-4821', chassis: 'CHASSIS-1',
  amount: 1000, date: '2026-12-18', method: 'Cash', reference: 'CASH-1', balance: 10000,
}

describe('browser-local receipt store', () => {
  beforeEach(async () => clearAndRestore([]))

  it('saves and lists receipt records', async () => {
    await saveReceipt(receipt)
    expect(await listReceipts()).toEqual([receipt])
  })

  it('restores a backup atomically, replacing existing entries', async () => {
    await saveReceipt(receipt)
    const restored = { ...receipt, id: 'restored-2', receiptNo: 'RCP-2026-0002' }
    await clearAndRestore([restored])
    expect(await listReceipts()).toEqual([restored])
  })
})
