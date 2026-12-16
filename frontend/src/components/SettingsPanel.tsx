import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { deleteSetting, listSettings, saveSetting } from '../api/app'
import type { Setting } from '../types/app'

export function SettingsPanel() {
  const [settings, setSettings] = useState<Setting[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [key, setKey] = useState('')
  const [value, setValue] = useState('')

  const reload = useCallback(async () => {
    try {
      setSettings(await listSettings())
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    }
  }, [])

  useEffect(() => {
    let active = true
    listSettings()
      .then((list) => active && setSettings(list))
      .catch((err: Error) => active && setError(err.message))
    return () => {
      active = false
    }
  }, [])

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    try {
      await action()
      await reload()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    const k = key.trim()
    if (!k) return
    void run(async () => {
      await saveSetting(k, value)
      setKey('')
      setValue('')
    })
  }

  return (
    <section className="card">
      <h2>Settings</h2>
      <p className="muted">Stored in the local SQLite database.</p>

      <form className="row" onSubmit={onSubmit}>
        <input aria-label="Key" placeholder="Key" value={key} onChange={(e) => setKey(e.target.value)} />
        <input aria-label="Value" placeholder="Value" value={value} onChange={(e) => setValue(e.target.value)} />
        <button type="submit" disabled={busy || !key.trim()}>Save</button>
      </form>

      {error && <p className="error">{error}</p>}
      {!settings && !error && <p className="muted">Loading…</p>}
      {settings?.length === 0 && <p className="muted">No settings yet.</p>}
      {settings && settings.length > 0 && (
        <table>
          <thead>
            <tr><th>Key</th><th>Value</th><th>Updated (UTC)</th><th /></tr>
          </thead>
          <tbody>
            {settings.map((s) => (
              <tr key={s.key}>
                <td><code>{s.key}</code></td>
                <td>{s.value}</td>
                <td className="muted">{s.updatedAt}</td>
                <td>
                  <button type="button" className="link" disabled={busy} onClick={() => void run(() => deleteSetting(s.key))}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
