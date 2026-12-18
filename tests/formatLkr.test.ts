import { describe, expect, it } from 'vitest'
import { formatLkr } from '../src/utils/formatLkr'

describe('formatLkr', () => {
  it('formats LKR with two fractional digits', () => {
    expect(formatLkr(3600)).toBe('LKR 3,600.00')
  })

  it('supports amount-only display and non-finite values', () => {
    expect(formatLkr(1650, false)).toBe('1,650.00')
    expect(formatLkr(Number.NaN)).toBe('LKR 0.00')
  })
})
