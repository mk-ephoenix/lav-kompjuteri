import type { Payment, PaymentKind } from '../types/payment'
import { foldForSearch } from './text'

// Payout types ("Tip isplate") and the sums the Isplate screen shows and prints.

export const PAYMENT_KINDS: readonly { id: PaymentKind; label: string }[] = [
  { id: 'transfer', label: 'Žiralno' },
  { id: 'goods', label: 'Robno' },
  { id: 'cash', label: 'Gotovina' },
  { id: 'price_difference', label: 'Razlika u ceni' },
]

export const isPaymentKind = (id: string): id is PaymentKind => PAYMENT_KINDS.some((k) => k.id === id)

export const paymentKindLabel = (id: string) => PAYMENT_KINDS.find((k) => k.id === id)?.label ?? id

const folded = (text: string) => foldForSearch(text).replace(/[^a-z0-9]/g, '')

/** A type typed by hand or read from a table: its label ("ziralno", "Razlika u ceni") or id ("cash"). */
export function parsePaymentKind(text: string): PaymentKind | null {
  const t = folded(text)
  return PAYMENT_KINDS.find((k) => folded(k.label) === t || folded(k.id) === t)?.id ?? null
}

const round2 = (n: number) => Math.round(n * 100) / 100 + 0

/** Sum of the amounts, rounded to 2 decimals at each step like the Go side. */
export const sumAmounts = (rows: readonly Payment[]) => rows.reduce((sum, p) => round2(sum + p.amount), 0)

/** The sum per type, for the lines under the printed reports. */
export function sumByKind(rows: readonly Payment[]): Record<PaymentKind, number> {
  const sums: Record<PaymentKind, number> = { transfer: 0, goods: 0, cash: 0, price_difference: 0 }
  for (const p of rows) {
    if (isPaymentKind(p.kind)) sums[p.kind] = round2(sums[p.kind] + p.amount)
  }
  return sums
}

/** Newest first: by date, then ID (the order the Go side lists payouts in). */
export const byNewest = (a: Payment, b: Payment) =>
  a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1
