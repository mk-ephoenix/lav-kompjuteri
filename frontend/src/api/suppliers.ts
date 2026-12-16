import type { Supplier } from '../types/supplier'
import { SAMPLE_SUPPLIERS } from './sampleSuppliers'

// TEMPORARY in-memory mock: the backend has no /api/suppliers yet.
// The functions already have the shape of real fetch wrappers (async, throw an
// Error with a message for the user), so the screen does not change when they
// are replaced by calls to GET/POST/PUT/DELETE /api/suppliers.
// Changes live only until the page is reloaded.

let store: Supplier[] = SAMPLE_SUPPLIERS.map((s) => ({ ...s }))

/** All suppliers, newest first. */
export async function listSuppliers(): Promise<Supplier[]> {
  return store.map((s) => ({ ...s }))
}

/** Adds a supplier. Throws if the code is already taken. */
export async function createSupplier(supplier: Supplier): Promise<Supplier> {
  if (store.some((s) => s.code === supplier.code)) {
    throw new Error(`Dobavljač sa šifrom ${supplier.code} već postoji.`)
  }
  store = [{ ...supplier }, ...store]
  return { ...supplier }
}

/** Replaces the supplier that has `code` (the code itself may change). */
export async function updateSupplier(code: string, supplier: Supplier): Promise<Supplier> {
  if (!store.some((s) => s.code === code)) {
    throw new Error(`Dobavljač sa šifrom ${code} ne postoji.`)
  }
  if (supplier.code !== code && store.some((s) => s.code === supplier.code)) {
    throw new Error(`Dobavljač sa šifrom ${supplier.code} već postoji.`)
  }
  store = store.map((s) => (s.code === code ? { ...supplier } : s))
  return { ...supplier }
}

export async function deleteSupplier(code: string): Promise<void> {
  if (!store.some((s) => s.code === code)) {
    throw new Error(`Dobavljač sa šifrom ${code} ne postoji.`)
  }
  store = store.filter((s) => s.code !== code)
}
