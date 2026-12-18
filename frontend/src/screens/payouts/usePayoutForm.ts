import { useEffect, useMemo, useState } from 'react'
import { createPayment, deletePayment, listPayments, nextPaymentReceiptNumber, updatePayment } from '../../api/payments'
import { errorMessage, useRecordList } from '../../hooks/useRecordList'
import type { Payment, PaymentKind } from '../../types/payment'
import { parseIsoDate, toIsoDate } from '../../utils/formatDate'
import { parseDecimal } from '../../utils/formatNumber'
import { byNewest, isPaymentKind } from '../../utils/payments'
import type { Suppliers } from './useSuppliers'

// The "Unos" form of the Isplate screen on top of useRecordList. The list is
// all payouts (it is also "Spisak svih isplata"); the Unos grid shows those of
// the supplier in the form. Loading all of them, rather than per supplier,
// keeps the payout loaded into the form when its supplier code is changed.

/** Form contents; numbers stay text while typing. */
export interface PayoutDraft {
  supplierCode: string
  amount: string
  /** "YYYY-MM-DD" */
  date: string
  receiptNumber: string
  bankAccount: string
  note: string
  kind: PaymentKind
}

const freshDraft = (): PayoutDraft => ({
  supplierCode: '',
  amount: '0.00',
  date: toIsoDate(new Date()),
  receiptNumber: '',
  bankAccount: '',
  note: '',
  kind: 'transfer',
})

const draftFrom = (p: Payment): PayoutDraft => ({
  supplierCode: p.supplierCode,
  // No thousands separator in the input, so it can be edited as is.
  amount: p.amount.toFixed(2),
  date: p.date,
  receiptNumber: p.receiptNumber,
  bankAccount: p.bankAccount,
  note: p.note,
  kind: isPaymentKind(p.kind) ? p.kind : 'transfer',
})

export const paymentRowKey = (p: Payment) => String(p.id)

/** `onChanged` runs after a payout is saved or deleted, so other lists reload. */
export function usePayoutForm(suppliers: Suppliers, onChanged: () => void) {
  const list = useRecordList<Payment, PayoutDraft>({
    load: listPayments,
    getKey: paymentRowKey,
    emptyDraft: freshDraft(),
    toDraft: draftFrom,
    fromDraft: (d, editing) => {
      // Same rules, order and texts as the Go side (backend/payments.go), checked here first.
      const code = d.supplierCode.trim()
      if (code === '') return 'Izaberite dobavljača.'
      if (suppliers.suppliers.state === 'ready' && !suppliers.find(code)) return `Dobavljač sa šifrom ${code} ne postoji.`
      const amount = parseDecimal(d.amount)
      if (amount === null || amount <= 0) return 'Iznos mora biti broj veći od nule.'
      if (!parseIsoDate(d.date)) return 'Unesite ispravan datum.'
      return {
        id: editing?.id ?? 0,
        date: d.date,
        supplierCode: code,
        supplierName: '',
        amount,
        kind: d.kind,
        receiptNumber: d.receiptNumber.trim(),
        bankAccount: d.bankAccount.trim(),
        note: d.note.trim(),
      }
    },
    create: createPayment,
    update: (p) => updatePayment(p),
    remove: (p) => deletePayment(p.id),
    insertNew: 'first',
    messages: {
      saved: 'Isplata je sačuvana.',
      deleted: 'Isplata je obrisana.',
      selectFirst: 'Izaberite isplatu u tabeli.',
      confirmDelete: (p) => `Obrisati isplatu ${p.id} ${p.supplierName}?`,
    },
    onSaved: onChanged,
    onDeleted: onChanged,
  })
  const { ready, setDraft, setStatus } = list
  const isNew = list.editingKey === null

  // A new payout gets the next "Broj priznanice" (editable). Bumped by Novi.
  const [proposal, setProposal] = useState(0)
  useEffect(() => {
    if (!ready || !isNew) return
    let cancelled = false
    nextPaymentReceiptNumber().then(
      (receiptNumber) => {
        // Only into an empty field: never over what the user typed.
        if (!cancelled) setDraft((d) => (d.receiptNumber === '' ? { ...d, receiptNumber } : d))
      },
      (err: unknown) => {
        if (!cancelled) setStatus({ kind: 'error', text: errorMessage(err, 'Broj priznanice nije predložen.') })
      },
    )
    return () => {
      cancelled = true
    }
    // setDraft / setStatus are state setters (stable).
  }, [ready, isNew, proposal, setDraft, setStatus])

  /** Novi: an empty form with today's date and a proposed receipt number. */
  const startNew = () => {
    list.startNew(freshDraft())
    setProposal((n) => n + 1)
  }

  /**
   * A new payout takes the supplier's bank account into "Tekuci racun", when
   * that is empty or still holds the previous supplier's account.
   */
  const setSupplierCode = (supplierCode: string) =>
    setDraft((d) => {
      if (!isNew) return { ...d, supplierCode }
      const before = suppliers.find(d.supplierCode)
      const after = suppliers.find(supplierCode)
      const auto = d.bankAccount.trim() === '' || (before !== null && d.bankAccount === before.bankAccount)
      return { ...d, supplierCode, bankAccount: auto ? (after?.bankAccount ?? '') : d.bankAccount }
    })

  // Newest first, also after saving a payout with an older date.
  const items = useMemo(() => [...list.items].sort(byNewest), [list.items])

  return { list, items, startNew, setSupplierCode }
}

export type PayoutForm = ReturnType<typeof usePayoutForm>
