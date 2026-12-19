import type { ImportCheck, ImportField } from '../../components/ImportDialog'
import type { Payment, PaymentKind } from '../../types/payment'
import type { Supplier } from '../../types/supplier'
import { normalizeImportCode, parseImportAmount, parseImportDate } from '../../utils/importValues'
import { parsePaymentKind } from '../../utils/payments'

// "Uvoz isplata": the fields a column can be imported into and how a row
// becomes a payout (docs/screens/payouts, "Import").

export const PAYMENT_IMPORT_FIELDS: readonly ImportField[] = [
  {
    id: 'supplierCode',
    label: 'Šifra',
    aliases: ['šifra dobavljača', 'šifra dob.', 'dobavljač'],
    required: true,
    width: 70,
    align: 'right',
  },
  { id: 'amount', label: 'Iznos', aliases: ['isplaćeni iznos', 'iznos isplate'], required: true, width: 110, align: 'right' },
  { id: 'date', label: 'Datum', aliases: ['datum isplate'], width: 90 },
  { id: 'kind', label: 'Tip', aliases: ['tip isplate'], width: 100 },
  { id: 'receiptNumber', label: 'Priznanica', aliases: ['broj priznanice', 'br.prizn.', 'br. priznanice', 'priz.'], width: 100 },
  { id: 'bankAccount', label: 'Tekući račun', aliases: ['tekuci', 'tekuci r.', 'račun', 'žiro račun'], width: 150 },
  { id: 'note', label: 'Napomena', aliases: [], width: 160 },
]

/** Same supplier, date, amount and receipt number: the same payout (saved, or twice in one file). */
export const duplicateKey = (p: Pick<Payment, 'supplierCode' | 'date' | 'amount' | 'receiptNumber'>) =>
  `${p.supplierCode}|${p.date}|${Math.round(p.amount * 100)}|${p.receiptNumber.trim()}`

interface ImportDefaults {
  /** The form's "Datum isplate" (today if empty), for rows without a date. */
  date: string
  /** The form's "Tip isplate", for rows without a type. */
  kind: PaymentKind
}

/** Checks one imported row like the Go side does (backend/payments.go), with row-sized messages. */
export function paymentFromCells(
  suppliers: readonly Supplier[],
  defaults: ImportDefaults,
  existing: readonly Payment[],
): (cells: Readonly<Record<string, string>>) => ImportCheck<Payment> {
  // A row with the same supplier, date, amount and receipt number as a saved
  // payout was imported before (e.g. the same file twice): skipped.
  const saved = new Set(existing.map(duplicateKey))
  return (cells) => {
    const code = normalizeImportCode(cells.supplierCode ?? '')
    if (code === '') return { error: 'Nema šifre dobavljača.' }
    const supplier = suppliers.find((s) => s.code === code)
    if (!supplier) return { error: `Dobavljač sa šifrom ${code} ne postoji.` }
    const amount = parseImportAmount(cells.amount ?? '')
    if (amount === null || amount <= 0) return { error: 'Iznos mora biti broj veći od nule.' }
    const dateText = cells.date ?? ''
    const date = dateText === '' ? defaults.date : parseImportDate(dateText)
    if (date === null) return { error: `Neispravan datum: ${dateText}` }
    const kindText = cells.kind ?? ''
    const kind = kindText === '' ? defaults.kind : parsePaymentKind(kindText)
    if (kind === null) return { error: `Nepoznat tip isplate: ${kindText}` }
    const receiptNumber = cells.receiptNumber ?? ''
    if (saved.has(duplicateKey({ supplierCode: supplier.code, date, amount, receiptNumber })))
      return { error: 'Isplata već postoji.' }
    return {
      record: {
        id: 0,
        date,
        supplierCode: supplier.code,
        supplierName: supplier.name,
        amount,
        kind,
        receiptNumber,
        // Like the form: an empty account takes the supplier's.
        bankAccount: cells.bankAccount || supplier.bankAccount,
        note: cells.note ?? '',
      },
    }
  }
}
