// Types shared across the UI. They are generated from the Go structs by Wails
// (frontend/wailsjs/go/models.ts); re-export them here so components never
// import from wailsjs directly.
import type { backend, database } from '../../wailsjs/go/models'

export type AppStatus = backend.Status
export type DatabaseInfo = database.Info
export type Setting = database.Setting
