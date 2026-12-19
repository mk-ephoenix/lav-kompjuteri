// Result of RestoreDatabase (backend/backup.go): the restored file's name and
// the full path of the safety copy of the data it replaced.
import type { backend } from '../../wailsjs/go/models'

export type RestoreResult = backend.RestoreResult
