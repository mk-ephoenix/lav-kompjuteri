// Typed wrappers around the packaging methods on backend.App
// (backend/packaging.go). Rejections carry a Serbian message for the user.
import * as App from '../../wailsjs/go/backend/App'
import type { Packaging } from '../types/packaging'
import { call } from './errors'

/** All packaging, ordered by ID. */
export function listPackaging(): Promise<Packaging[]> {
  return call(App.ListPackaging())
}

/** Adds packaging (its id is ignored) and returns it with the new ID. */
export function createPackaging(packaging: Packaging): Promise<Packaging> {
  return call(App.CreatePackaging(packaging))
}

/** Replaces the packaging with `packaging.id`. */
export function updatePackaging(packaging: Packaging): Promise<Packaging> {
  return call(App.UpdatePackaging(packaging))
}

export function deletePackaging(id: number): Promise<void> {
  return call(App.DeletePackaging(id))
}
