import { useEffect, useState } from 'react'
import { getStatus } from '../api/app'
import type { AppStatus } from '../types/app'

export function StatusPanel() {
  const [status, setStatus] = useState<AppStatus | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getStatus()
      .then(setStatus)
      .catch((err: Error) => setError(err.message))
  }, [])

  return (
    <section className="card">
      <h2>Status</h2>
      {error && <p className="error">{error}</p>}
      {!error && !status && <p className="muted">Loading…</p>}
      {status && !status.ok && <p className="error">{status.error}</p>}
      {status?.ok && status.database && (
        <dl className="facts">
          <dt>Database</dt>
          <dd><code>{status.database.path}</code></dd>
          <dt>SQLite</dt>
          <dd>{status.database.sqliteVersion}</dd>
          <dt>Journal mode</dt>
          <dd>{status.database.journalMode}</dd>
          <dt>Foreign keys</dt>
          <dd>{status.database.foreignKeys ? 'on' : 'off'}</dd>
          <dt>Schema version</dt>
          <dd>{status.database.schemaVersion}</dd>
        </dl>
      )}
    </section>
  )
}
