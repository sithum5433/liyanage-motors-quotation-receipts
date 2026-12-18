export function formatLkr(amount: number, withCurrency = true) {
  const formatted = new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
  return withCurrency ? `LKR ${formatted}` : formatted
}
