import type { PurchasePoint } from '../types/purchasePoint'
import type { Supplier } from '../types/supplier'

// The checks the Go side makes on a supplier (backend/internal/database/suppliers.go),
// with the same Serbian messages, so the form and the import report them
// before saving.

export function trimSupplier(s: Supplier): Supplier {
  return {
    ...s,
    code: s.code.trim(),
    name: s.name.trim(),
    address: s.address.trim(),
    city: s.city.trim(),
    phone: s.phone.trim(),
    registrationNumber: s.registrationNumber.trim(),
    decisionNumber: s.decisionNumber.trim(),
    bankAccount: s.bankAccount.trim(),
    taxId: s.taxId.trim(),
    farmId: s.farmId.trim(),
  }
}

/**
 * The first problem of a trimmed supplier, or null. `points` null = the
 * purchase points aren't loaded: `Sabirno mesto` is left to the Go side.
 */
export function supplierProblem(s: Supplier, points: readonly PurchasePoint[] | null): string | null {
  if (s.code === '') return 'Unesite šifru dobavljača.'
  if (!/^\d+$/.test(s.code)) return 'Šifra sme da sadrži samo cifre.'
  if (s.name === '') return 'Unesite ime dobavljača.'
  if (s.registrationNumber !== '' && !/^(\d{13}|\d{8})$/.test(s.registrationNumber))
    return 'Matični broj mora imati 13 cifara (JMBG) ili 8 cifara (matični broj firme).'
  if (s.taxId !== '' && !/^\d{9}$/.test(s.taxId)) return 'PIB mora imati 9 cifara.'
  if (s.farmId !== '' && !/^\d{12}$/.test(s.farmId)) return 'BPG mora imati 12 cifara.'
  if (points && s.collectionPoint !== 0 && !points.some((p) => p.id === s.collectionPoint))
    return `Otkupno mesto sa šifrom ${s.collectionPoint} ne postoji.`
  return null
}

/** "Sabirno mesto" as the grid and printouts show it: the purchase point's name, or its number if unknown. */
export function collectionPointName(id: number, points: readonly PurchasePoint[]): string {
  if (id === 0) return ''
  return points.find((p) => p.id === id)?.name ?? String(id)
}
