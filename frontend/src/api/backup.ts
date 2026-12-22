// Typed wrappers around the backup methods on backend.App (backend/backup.go),
// used by the Rezervna kopija screen. Rejections carry a Serbian message.
import * as App from '../../wailsjs/go/backend/App'
import type { RestoreResult } from '../types/backup'
import { call } from './errors'

/** Asks where to save and writes a copy of the database. The saved file's name, or "" if cancelled. */
export function backupDatabase(): Promise<string> {
  return call(App.BackupDatabase())
}

/**
 * Asks for a backup file and replaces the database with it (the current data
 * is first copied to a safety copy). The restored file's name and the safety
 * copy's full path; `fileName` "" if cancelled.
 */
export function restoreDatabase(): Promise<RestoreResult> {
  return call(App.RestoreDatabase())
}
