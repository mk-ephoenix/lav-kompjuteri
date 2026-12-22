// Typed wrappers around the supplier methods on backend.App
// (backend/suppliers.go). Data is stored in the local SQLite database.
// Rejections carry a Serbian message meant for the user
// (e.g. "Dobavljač sa šifrom 12 već postoji.").
import * as App from '../../wailsjs/go/backend/App'
import type { Supplier } from '../types/supplier'
import { call } from './errors'

/** All suppliers, newest first. */
export function listSuppliers(): Promise<Supplier[]> {
  return call(App.ListSuppliers())
}

/** Adds a supplier. Rejects if the code is already taken. */
export function createSupplier(supplier: Supplier): Promise<Supplier> {
  return call(App.CreateSupplier(supplier))
}

/** Replaces the supplier that has `code` (the code itself may change). */
export function updateSupplier(code: string, supplier: Supplier): Promise<Supplier> {
  return call(App.UpdateSupplier(code, supplier))
}

export function deleteSupplier(code: string): Promise<void> {
  return call(App.DeleteSupplier(code))
}

/**
 * Saves imported suppliers in one transaction ("Uvoz dobavljača") and returns
 * how many were saved. All or nothing: rejects with "Red n: …" (n counting
 * `suppliers` from 1) and saves none if a row is wrong.
 */
export function importSuppliers(suppliers: Supplier[]): Promise<number> {
  return call(App.ImportSuppliers(suppliers))
}
