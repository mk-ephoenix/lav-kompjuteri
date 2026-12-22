// Typed wrappers around the Go methods on backend.App (see backend/app.go).
// UI code calls these, never wailsjs directly.
import * as App from '../../wailsjs/go/backend/App'
import type { AppStatus, Setting } from '../types/app'
import { call } from './errors'

export function getStatus(): Promise<AppStatus> {
  return call(App.Status())
}

export function listSettings(): Promise<Setting[]> {
  return call(App.ListSettings())
}

export function saveSetting(key: string, value: string): Promise<Setting> {
  return call(App.SetSetting(key, value))
}

export function deleteSetting(key: string): Promise<void> {
  return call(App.DeleteSetting(key))
}

/** Tells Go whether the print preview is open, for the close question (backend/close.go). */
export function setPrintPreviewOpen(open: boolean): Promise<void> {
  return call(App.SetPrintPreviewOpen(open))
}

/** The running app's version (wails.json → info.productVersion). */
export function getVersion(): Promise<string> {
  return call(App.Version())
}
