// Typed wrappers around the purchase point methods on backend.App
// (backend/purchase_points.go). Rejections carry a Serbian message for the user.
import * as App from '../../wailsjs/go/backend/App'
import type { PurchasePoint } from '../types/purchasePoint'
import { call } from './errors'

/** All purchase points, ordered by Sifra (id). */
export function listPurchasePoints(): Promise<PurchasePoint[]> {
  return call(App.ListPurchasePoints())
}

/** Adds a purchase point (its id is ignored) and returns it with the new Sifra. */
export function createPurchasePoint(point: PurchasePoint): Promise<PurchasePoint> {
  return call(App.CreatePurchasePoint(point))
}

/** Replaces the purchase point with `point.id`. */
export function updatePurchasePoint(point: PurchasePoint): Promise<PurchasePoint> {
  return call(App.UpdatePurchasePoint(point))
}

export function deletePurchasePoint(id: number): Promise<void> {
  return call(App.DeletePurchasePoint(id))
}
