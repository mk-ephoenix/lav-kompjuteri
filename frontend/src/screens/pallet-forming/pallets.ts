import type { FreeReceiptNote, FreeReceiptNoteItem, Pallet, PalletItem } from '../../types/pallet'

// Pure rules of the Formiranje paleta screen
// (docs/screens/pallet-forming/DESCRIPTION.md, "Data & Rules").

/** The first letter of a word in capitals without diacritics ("č" -> "C", "đ" -> "D"). */
const initial = (word: string) =>
  word
    .charAt(0)
    .replace(/[đĐ]/, 'd')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()

/**
 * The number prefix taken from a fruit's name: the first letters of its first
 * two words ("Sveža jagoda bez peteljke" -> "SJ"), or the first letter and "_"
 * for a one-word name ("Brkati" -> "B_"); "" for an empty name.
 */
export function fruitPrefix(name: string): string {
  const words = name.trim().split(/\s+/).filter((w) => w !== '')
  if (words.length === 0) return ''
  if (words.length === 1) return `${initial(words[0])}_`
  return initial(words[0]) + initial(words[1])
}

const round2 = (n: number) => Math.round(n * 100) / 100

/**
 * The sheet with its masses worked out from its items, the same way Go does
 * (backend/internal/database/pallets.go): Masa robe = Σ net, Masa ambalaze =
 * Σ per-item packaging mass (already rounded per item), crates = Σ received
 * crates, UKUPNO = robe + ambalaža + palete; all to 2 decimals.
 */
export function withItems(pallet: Pallet, items: readonly PalletItem[]): Pallet {
  const netMass = round2(items.reduce((sum, it) => sum + it.net, 0))
  const packagingMass = round2(items.reduce((sum, it) => sum + it.packagingMass, 0))
  return {
    ...pallet,
    netMass,
    packagingMass,
    crates: items.reduce((sum, it) => sum + it.crates, 0),
    gross: round2(netMass + packagingMass + pallet.palletWeight),
  }
}

/** A pallet item taken off its sheet, as the free-items grid lists it again. */
export function freeItemOf(it: PalletItem): FreeReceiptNoteItem {
  return {
    id: it.receiptNoteItemId,
    receiptNoteId: it.receiptNoteId,
    receiptNoteNumber: it.receiptNoteNumber,
    date: it.receiptNoteDate,
    supplierCode: it.supplierCode,
    supplierName: it.supplierName,
    fruitId: it.fruitId,
    fruitName: it.fruitName,
    packagingName: it.packagingName,
    price: it.price,
    gross: it.gross,
    net: it.net,
    received: it.crates,
    issued: it.issued,
    packagingMass: it.packagingMass,
  }
}

/** The note of a pallet item taken off its sheet, as the notes grid lists it. */
export function freeNoteOf(it: PalletItem): FreeReceiptNote {
  return {
    id: it.receiptNoteId,
    number: it.receiptNoteNumber,
    date: it.receiptNoteDate,
    supplierCode: it.supplierCode,
    supplierName: it.supplierName,
  }
}

/** The leading number of a receipt note's number ("95/2" -> 95), or 0. */
const leadingNumber = (number: string) => Number(/^\d+/.exec(number.trim())?.[0] ?? 0)

/** Free notes as Go lists them: newest first (date, then number, then id). */
export function byNoteNewestFirst(a: FreeReceiptNote, b: FreeReceiptNote): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1
  const n = leadingNumber(b.number) - leadingNumber(a.number)
  if (n !== 0) return n
  if (a.number !== b.number) return a.number < b.number ? 1 : -1
  return b.id - a.id
}

/** Pallet sheets as Go lists them: newest first (date, then id). */
export function byPalletNewestFirst(a: Pallet, b: Pallet): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1
  return b.id - a.id
}

/** "Paletni list je na zamrzavanju 3 i ne može se menjati." (or "obrisati"). */
export const frozenMessage = (p: Pallet, verb: 'menjati' | 'obrisati') =>
  `Paletni list je na zamrzavanju ${p.freezingNumber} i ne može se ${verb}.`
