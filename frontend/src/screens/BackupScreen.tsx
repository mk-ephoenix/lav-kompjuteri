import { useState } from 'react'
import { backupDatabase, restoreDatabase } from '../api/backup'
import { ScreenFooter, ScreenHeader, StatusLine, ToolbarButton, type Status } from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { errorMessage } from '../hooks/useRecordList'
import './BackupScreen.css'

// Spec: docs/screens/backup/DESCRIPTION.md. Copies the whole database to a
// file and puts such a copy back.

const BACKUP_FAILED = 'Rezervnu kopiju nije moguće napraviti.'
const RESTORE_FAILED = 'Vraćanje rezervne kopije nije uspelo.'
const CONFIRM_RESTORE =
  'Svi sadašnji podaci biće zamenjeni podacima iz rezervne kopije koju izaberete. ' +
  'Sadašnji podaci se pre toga čuvaju kao sigurnosna kopija u folderu sa podacima programa.\n\nNastaviti?'

export function BackupScreen({ onBack }: { onBack: () => void }) {
  const [status, setStatus] = useState<Status | null>(null)
  const [busy, setBusy] = useState(false)

  const backup = async () => {
    setBusy(true)
    setStatus({ kind: 'info', text: 'Pravljenje rezervne kopije…' })
    try {
      const name = await backupDatabase()
      setStatus(name ? { kind: 'info', text: `Rezervna kopija je sačuvana: ${name}` } : null)
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, BACKUP_FAILED) })
    } finally {
      setBusy(false)
    }
  }

  const restore = async () => {
    if (!window.confirm(CONFIRM_RESTORE)) return
    setBusy(true)
    setStatus({ kind: 'info', text: 'Vraćanje rezervne kopije…' })
    try {
      const result = await restoreDatabase()
      if (!result.fileName) {
        setStatus(null)
        return
      }
      window.alert(
        `Podaci su vraćeni iz rezervne kopije ${result.fileName}.\n\n` +
          (result.safetyCopy ? `Prethodni podaci su sačuvani u:\n${result.safetyCopy}\n\n` : '') +
          'Program se ponovo učitava.',
      )
      // Every screen and shared list (e.g. the company details) loads again
      // from the restored data, starting on the home screen.
      window.location.replace(window.location.pathname)
      return
    } catch (err) {
      setStatus({ kind: 'error', text: errorMessage(err, RESTORE_FAILED) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen backup">
      <ScreenHeader icon="💾" title="Rezervna kopija">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} disabled={busy} />
        </nav>
      </ScreenHeader>

      <main className="screen__main backup__main">
        <section className="backup__panel" aria-label="Rezervna kopija">
          <div className="backup__action">
            <button type="button" className="backup__button" onClick={() => void backup()} disabled={busy}>
              <span aria-hidden="true">💾</span> Napravi rezervnu kopiju
            </button>
            <p>
              Čuva sve podatke programa u jedan fajl (npr. na USB disk). Pravite je redovno, bar jednom nedeljno, i
              čuvajte je van ovog računara.
            </p>
          </div>
          <div className="backup__action">
            <button type="button" className="backup__button" onClick={() => void restore()} disabled={busy}>
              <span aria-hidden="true">♻️</span> Vrati rezervnu kopiju
            </button>
            <p>
              Zamenjuje sve sadašnje podatke podacima iz izabrane rezervne kopije. Sadašnji podaci se pre toga čuvaju
              kao sigurnosna kopija u folderu sa podacima programa (njenu putanju program prikaže posle vraćanja).
            </p>
          </div>
          <StatusLine status={status} />
        </section>
      </main>

      <ScreenFooter />
    </div>
  )
}
