import { describe, expect, it } from 'vitest'
import { validateBackup } from '../src/backup/receiptBackup'

const sample = {
  id: 'receipt-1', receiptNo: 'RCP-2026-0001', customer: 'Nimal Perera',
  seller: 'Liyanage Motors', vehicle: 'Honda Dio', registration: 'WP CBA-4821',
  chassis: 'CHASSIS-1', amount: 50000, date: '2026-12-18', method: 'Cash',
  reference: '', balance: 450000,
}

describe('receipt backup validation', () => {
  it('accepts a version 1 backup with valid local receipt records', () => {
    expect(validateBackup({ version: 1, receipts: [sample] })).toEqual([sample])
  })

  it('rejects malformed, unsupported, or duplicate records before restore', () => {
    expect(() => validateBackup({ version: 2, receipts: [] })).toThrow('Unsupported backup format')
    expect(() => validateBackup({ version: 1, receipts: [{ ...sample, amount: -1 }] })).toThrow('invalid amount')
    expect(() => validateBackup({ version: 1, receipts: [sample, sample] })).toThrow('Duplicate receipt id')
  })
})
