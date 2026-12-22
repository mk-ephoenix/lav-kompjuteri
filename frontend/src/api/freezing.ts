// Typed wrappers around the freezing methods on backend.App (backend/freezing.go).
// Rejections carry a Serbian message for the user
// (e.g. "Zamrzavanje sa brojem 4 već postoji.").
import * as App from '../../wailsjs/go/backend/App'
import type { Freezing, Pallet } from '../types/freezing'
import { call } from './errors'

/** All freezings, newest first (Broj zamrzavanja descending). */
export function listFreezings(): Promise<Freezing[]> {
  return call(App.ListFreezings())
}

/** The proposed "Broj zamrzavanja" for a new freezing: highest + 1, or 1. */
export function nextFreezingNumber(): Promise<number> {
  return call(App.NextFreezingNumber())
}

/** Adds a freezing (its id is ignored) and returns it with the new id. */
export function createFreezing(freezing: Freezing): Promise<Freezing> {
  return call(App.CreateFreezing(freezing))
}

/** Replaces the freezing with `freezing.id`. */
export function updateFreezing(freezing: Freezing): Promise<Freezing> {
  return call(App.UpdateFreezing(freezing))
}

/** Deletes the freezing; its pallets become formed pallets again. */
export function deleteFreezing(id: number): Promise<void> {
  return call(App.DeleteFreezing(id))
}

/** "Formirane palete": the pallets on no freezing, by date, then id. */
export function listFormedPallets(): Promise<Pallet[]> {
  return call(App.ListFormedPallets())
}

/** The pallets on the freezing with `freezingId`, by id. */
export function listFreezingPallets(freezingId: number): Promise<Pallet[]> {
  return call(App.ListFreezingPallets(freezingId))
}

/** "Dodaj": puts a formed pallet on the freezing; returns the pallet. */
export function addFreezingPallet(freezingId: number, palletId: number): Promise<Pallet> {
  return call(App.AddFreezingPallet(freezingId, palletId))
}

/** "Skini": takes the pallet off the freezing; returns the pallet. */
export function removeFreezingPallet(freezingId: number, palletId: number): Promise<Pallet> {
  return call(App.RemoveFreezingPallet(freezingId, palletId))
}
