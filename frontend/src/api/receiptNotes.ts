// Typed wrappers around the receipt note methods on backend.App
// (backend/receipt_notes.go, backend/fruits.go). Rejections carry a Serbian
// message for the user.
import * as App from '../../wailsjs/go/backend/App'
import type {
  DailyReceiptRow,
  Fruit,
  ReceiptNote,
  ReceiptNoteItem,
  SupplierBalance,
} from '../types/receiptNote'
import { call } from './errors'

/** Fruit kinds ("Vrsta voća"), by name. Temporary until the Voće screen. */
export function listFruits(): Promise<Fruit[]> {
  return call(App.ListFruits())
}

/** All receipt notes, newest first. */
export function listReceiptNotes(): Promise<ReceiptNote[]> {
  return call(App.ListReceiptNotes())
}

export function listReceiptNoteItems(noteId: number): Promise<ReceiptNoteItem[]> {
  return call(App.ListReceiptNoteItems(noteId))
}

/** The proposed "Broj dokumenta" for a new note, e.g. "9537" (the user types "/<purchase point>"). */
export function nextReceiptNoteNumber(): Promise<string> {
  return call(App.NextReceiptNoteNumber())
}

export function createReceiptNote(note: ReceiptNote): Promise<ReceiptNote> {
  return call(App.CreateReceiptNote(note))
}

export function updateReceiptNote(note: ReceiptNote): Promise<ReceiptNote> {
  return call(App.UpdateReceiptNote(note))
}

/** Deletes the note and its items. */
export function deleteReceiptNote(id: number): Promise<void> {
  return call(App.DeleteReceiptNote(id))
}

export function createReceiptNoteItem(item: ReceiptNoteItem): Promise<ReceiptNoteItem> {
  return call(App.CreateReceiptNoteItem(item))
}

export function updateReceiptNoteItem(item: ReceiptNoteItem): Promise<ReceiptNoteItem> {
  return call(App.UpdateReceiptNoteItem(item))
}

export function deleteReceiptNoteItem(id: number): Promise<void> {
  return call(App.DeleteReceiptNoteItem(id))
}

/** Rows of "Finansijski izveštaj zaduženja za dan" for a date "YYYY-MM-DD". */
export function dailyReceiptReport(date: string): Promise<DailyReceiptRow[]> {
  return call(App.DailyReceiptReport(date))
}

/** The supplier's goods value, payments and packaging totals over all notes. */
export function getSupplierBalance(supplierCode: string): Promise<SupplierBalance> {
  return call(App.GetSupplierBalance(supplierCode))
}
