// Amounts on receipt notes, rounded like the Go side
// (backend/internal/database: base = net × price, VAT on the base).

const round2 = (n: number) => Math.round(n * 100) / 100 + 0

export interface AmountInput {
  net: number
  price: number
  vatRate: number
}

export interface Amounts {
  base: number
  vat: number
  total: number
}

/** "Osnovica", "Pdv" and "Ukupno" of one item. */
export function itemAmounts({ net, price, vatRate }: AmountInput): Amounts {
  const base = round2(net * price)
  const vat = round2((base * vatRate) / 100)
  return { base, vat, total: round2(base + vat) }
}

/** Sums of `itemAmounts` over all items. */
export function sumAmounts(items: AmountInput[]): Amounts {
  return items.map(itemAmounts).reduce(
    (sum, a) => ({ base: round2(sum.base + a.base), vat: round2(sum.vat + a.vat), total: round2(sum.total + a.total) }),
    { base: 0, vat: 0, total: 0 },
  )
}

/**
 * Neto from Bruto: the weight of the crates received (new + old) taken off.
 * `crateGrams` is one crate's weight ("Tezina", in grams).
 */
export function netWeight(gross: number, crateGrams: number, cratesReceived: number): number {
  return round2(Math.max(0, gross - (cratesReceived * crateGrams) / 1000))
}

/** Payment type labels ("Tip isplate"). */
export const PAYMENT_TYPES = [
  { id: 'transfer', label: 'Žiralno' },
  { id: 'goods', label: 'Robno' },
  { id: 'cash', label: 'Gotovina' },
] as const

export type PaymentType = (typeof PAYMENT_TYPES)[number]['id']

export const paymentTypeLabel = (id: string) => PAYMENT_TYPES.find((t) => t.id === id)?.label ?? id
