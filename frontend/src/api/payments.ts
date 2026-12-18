// Typed wrappers around the payout methods on backend.App (backend/payments.go).
// Rejections carry a Serbian message for the user
// (e.g. "Iznos mora biti broj veći od nule.").
import * as App from '../../wailsjs/go/backend/App'
import type { Payment } from '../types/payment'
import { call } from './errors'

/** All payouts, newest first (by date, then ID). */
export function listPayments(): Promise<Payment[]> {
  return call(App.ListPayments())
}

/** The payouts dated `date` ("YYYY-MM-DD"), newest first. */
export function listPaymentsByDate(date: string): Promise<Payment[]> {
  return call(App.ListPaymentsByDate(date))
}

/** The payouts to the supplier with `supplierCode`, newest first. */
export function listPaymentsBySupplier(supplierCode: string): Promise<Payment[]> {
  return call(App.ListPaymentsBySupplier(supplierCode))
}

/** The proposed "Broj priznanice" for a new payout. */
export function nextPaymentReceiptNumber(): Promise<string> {
  return call(App.NextPaymentReceiptNumber())
}

/** Adds a payout (its id is ignored) and returns it with the new ID and supplier name. */
export function createPayment(payment: Payment): Promise<Payment> {
  return call(App.CreatePayment(payment))
}

/** Replaces the payout with `payment.id`. */
export function updatePayment(payment: Payment): Promise<Payment> {
  return call(App.UpdatePayment(payment))
}

export function deletePayment(id: number): Promise<void> {
  return call(App.DeletePayment(id))
}

/**
 * Saves all `rows` in one transaction and returns how many were saved.
 * All or nothing: rejects with "Red <n>: <message>" (n counts `rows` from 1).
 */
export function importPayments(rows: Payment[]): Promise<number> {
  return call(App.ImportPayments(rows))
}
