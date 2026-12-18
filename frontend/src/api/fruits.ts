// Typed wrappers around the fruit methods on backend.App (backend/fruits.go).
// Rejections carry a Serbian message for the user.
import * as App from '../../wailsjs/go/backend/App'
import type { Fruit } from '../types/fruit'
import { call } from './errors'

/** All fruits, ordered by ID. */
export function listFruits(): Promise<Fruit[]> {
  return call(App.ListFruits())
}

/** Adds a fruit (its id is ignored) and returns it with the new ID. */
export function createFruit(fruit: Fruit): Promise<Fruit> {
  return call(App.CreateFruit(fruit))
}

/** Replaces the fruit with `fruit.id` (its VAT rate is kept). */
export function updateFruit(fruit: Fruit): Promise<Fruit> {
  return call(App.UpdateFruit(fruit))
}

export function deleteFruit(id: number): Promise<void> {
  return call(App.DeleteFruit(id))
}
