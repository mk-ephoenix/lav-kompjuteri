import type { ImportCheck, ImportField } from '../../components/ImportDialog'
import type { PurchasePoint } from '../../types/purchasePoint'
import type { Supplier } from '../../types/supplier'
import { foldHeader, normalizeImportCode } from '../../utils/importValues'
import { supplierProblem, trimSupplier } from '../../utils/supplierChecks'

// "Uvoz dobavljača": the fields a column can be imported into and how a row
// becomes a supplier (docs/screens/suppliers, "Import").

export const SUPPLIER_IMPORT_FIELDS: readonly ImportField[] = [
  { id: 'code', label: 'Šifra', aliases: ['šifra dobavljača', 'šifra dob.', 'sifra dob'], required: true, width: 70, align: 'right' },
  { id: 'name', label: 'Ime', aliases: ['ime i prezime', 'naziv', 'dobavljač'], required: true, width: 200 },
  { id: 'address', label: 'Adresa', aliases: [], width: 160 },
  { id: 'city', label: 'Mesto', aliases: ['grad'], width: 110 },
  { id: 'phone', label: 'Telefon', aliases: ['tel.', 'tel'], width: 100 },
  { id: 'registrationNumber', label: 'Matični broj', aliases: ['jmbg', 'mb'], width: 115 },
  { id: 'taxId', label: 'PIB', aliases: [], width: 90 },
  { id: 'decisionNumber', label: 'Rešenje', aliases: ['broj rešenja'], width: 90 },
  { id: 'farmId', label: 'BPG', aliases: ['broj gazdinstva'], width: 115 },
  { id: 'bankAccount', label: 'Tekući račun', aliases: ['tekuci', 'tekuci r.', 'račun', 'žiro račun'], width: 150 },
  { id: 'collectionPoint', label: 'Sabirno mesto', aliases: ['otkupno mesto'], width: 120 },
]

/** Two rows with the same code are the same supplier. */
export const duplicateKey = (s: Pick<Supplier, 'code'>) => s.code

/**
 * Digits as Excel may have stored them: a number loses its leading zero, so a
 * 12-digit JMBG is read as 13 digits and a 7-digit company number as 8;
 * spaces and dashes are dropped.
 */
function registrationNumber(text: string): string {
  const digits = /^[\d\s-]+$/.test(text) ? text.replace(/[\s-]/g, '') : text.trim()
  if (/^\d{12}$/.test(digits) || /^\d{7}$/.test(digits)) return `0${digits}`
  return digits
}

const digitsOnly = (text: string) => (/^[\d\s-]+$/.test(text) ? text.replace(/[\s-]/g, '') : text.trim())

/** "Sabirno mesto": a purchase point's Sifra or its name. Null if unknown. */
function collectionPoint(text: string, points: readonly PurchasePoint[]): number | null {
  const t = text.trim()
  if (t === '' || t === '0') return 0
  if (/^\d+$/.test(t)) return points.some((p) => p.id === Number(t)) ? Number(t) : null
  return points.find((p) => foldHeader(p.name) === foldHeader(t))?.id ?? null
}

/** Checks one imported row like the Go side does (backend/suppliers.go). */
export function supplierFromCells(
  existing: readonly Supplier[],
  points: readonly PurchasePoint[],
): (cells: Readonly<Record<string, string>>) => ImportCheck<Supplier> {
  const codes = new Set(existing.map((s) => s.code))
  return (cells) => {
    const code = normalizeImportCode(cells.code ?? '')
    if (code === '') return { error: 'Nema šifre dobavljača.' }
    // Checked in the Go side's order: the fields, the code, then the collection point.
    const pointText = cells.collectionPoint ?? ''
    const point = collectionPoint(pointText, points)
    const supplier = trimSupplier({
      code,
      name: cells.name ?? '',
      address: cells.address ?? '',
      city: cells.city ?? '',
      phone: cells.phone ?? '',
      registrationNumber: registrationNumber(cells.registrationNumber ?? ''),
      decisionNumber: cells.decisionNumber ?? '',
      bankAccount: cells.bankAccount ?? '',
      taxId: digitsOnly(cells.taxId ?? ''),
      farmId: digitsOnly(cells.farmId ?? ''),
      collectionPoint: point ?? 0,
    })
    const problem = supplierProblem(supplier, points)
    if (problem) return { error: problem }
    if (codes.has(supplier.code)) return { error: `Dobavljač sa šifrom ${supplier.code} već postoji.` }
    if (point === null) return { error: `Nepoznato sabirno mesto: ${pointText}` }
    return { record: supplier }
  }
}
