// Typed wrappers around the pallet sheet methods on backend.App
// (backend/pallets.go). Rejections carry a Serbian message for the user
// (e.g. "Paletni list je na zamrzavanju 3 i ne može se menjati.").
import * as App from '../../wailsjs/go/backend/App'
import type { FreeReceiptNote, FreeReceiptNoteItem, Pallet, PalletItem } from '../types/pallet'
import { call } from './errors'

/** All pallet sheets with their computed masses, newest first (date, then id). */
export function listPallets(): Promise<Pallet[]> {
  return call(App.ListPallets())
}

/** The proposed "Broj paletnog lista" for `prefix`: "SJ4" when "SJ3" is the highest. */
export function nextPalletNumber(prefix: string): Promise<string> {
  return call(App.NextPalletNumber(prefix))
}

/** Adds a sheet (only number, date, fruitId and palletWeight are read); returns it, empty. */
export function createPallet(pallet: Pallet): Promise<Pallet> {
  return call(App.CreatePallet(pallet))
}

/** Replaces number, date, fruit and pallet weight of the sheet with `pallet.id`. */
export function updatePallet(pallet: Pallet): Promise<Pallet> {
  return call(App.UpdatePallet(pallet))
}

/** Deletes the sheet; its items become free again. */
export function deletePallet(id: number): Promise<void> {
  return call(App.DeletePallet(id))
}

/** The items of the sheet, in the order they were added. */
export function listPalletItems(palletId: number): Promise<PalletItem[]> {
  return call(App.ListPalletItems(palletId))
}

/** The receipt notes with an item of `fruitId` on no pallet, newest first. */
export function listFreeReceiptNotes(fruitId: number): Promise<FreeReceiptNote[]> {
  return call(App.ListFreeReceiptNotes(fruitId))
}

/** The note's items of `fruitId` that are on no pallet, by id. */
export function listFreeReceiptNoteItems(noteId: number, fruitId: number): Promise<FreeReceiptNoteItem[]> {
  return call(App.ListFreeReceiptNoteItems(noteId, fruitId))
}

/** "Dodaj": puts the receipt-note item on the sheet; returns the new pallet item. */
export function addPalletItem(palletId: number, receiptNoteItemId: number): Promise<PalletItem> {
  return call(App.AddPalletItem(palletId, receiptNoteItemId))
}

/** "Skini": takes the pallet item (PalletItem.id) off its sheet. */
export function removePalletItem(palletItemId: number): Promise<void> {
  return call(App.RemovePalletItem(palletItemId))
}
