// Typed wrappers around the KEP (turnover ledger) methods on backend.App
// (backend/turnover_ledger.go). Rejections carry a Serbian message for the user
// (e.g. "Unesite opis knjiženja.").
import * as App from '../../wailsjs/go/backend/App'
import type { LedgerEntry } from '../types/turnoverLedger'
import { call } from './errors'

/** The entries of one purchase point, by date, then in the order they were entered. */
export function listLedgerEntries(purchasePointId: number): Promise<LedgerEntry[]> {
  return call(App.ListLedgerEntries(purchasePointId))
}

/** Adds an entry (its id is ignored); an automatic one is computed by Go. */
export function createLedgerEntry(entry: LedgerEntry): Promise<LedgerEntry> {
  return call(App.CreateLedgerEntry(entry))
}

/** Replaces the entry with `entry.id`; an automatic one is recomputed. */
export function updateLedgerEntry(entry: LedgerEntry): Promise<LedgerEntry> {
  return call(App.UpdateLedgerEntry(entry))
}

export function deleteLedgerEntry(id: number): Promise<void> {
  return call(App.DeleteLedgerEntry(id))
}
