import { useId, useState } from 'react'
import { LookupButton } from '../components/FormFields'
import { PREVIEW_MESSAGE, PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, StatusLine, ToolbarButton, type Status } from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { useProgressAnimation } from '../hooks/useProgressAnimation'
import { Gauge } from './audit/Gauge'
import './ReindexDatabaseScreen.css'

// Spec: docs/screens/reindex-database/DESCRIPTION.md and the screenshots next to it.
// UI preview: Reindeksiraj bazu runs the gauge and the Tabela bar from 0 to
// 100 (pretend progress), then reports PREVIEW_MESSAGE; the TRS path can be
// typed; the other buttons only report PREVIEW_MESSAGE.

export function ReindexDatabaseScreen({ onBack }: { onBack: () => void }) {
  const [trsPath, setTrsPath] = useState('')
  const [status, setStatus] = useState<Status | null>(null)
  const trsId = useId()
  const notYet = () => setStatus({ kind: 'info', text: PREVIEW_MESSAGE })
  const progress = useProgressAnimation()
  const percent = Math.round(progress.value)

  const reindex = () => {
    setStatus(null)
    progress.start(notYet)
  }

  return (
    <div className="screen reindex">
      <ScreenHeader icon="🛠️" title="Reindeksiranje baze">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <main className="screen__main reindex__main">
        <div className="reindex__box">
          <div className="reindex__top">
            <Gauge value={progress.value} label={`Napredak reindeksiranja: ${percent} %`} />
            <button type="button" className="reindex__button" onClick={reindex} disabled={progress.running}>
              <span aria-hidden="true">♻️</span> Reindeksiraj bazu
            </button>
          </div>

          <div className="reindex__progress">
            <span id={`${trsId}-table`}>Tabela</span>
            <progress max={100} value={progress.value} aria-labelledby={`${trsId}-table`} />
          </div>

          <StatusLine status={status} />

          <div className="reindex__repair">
            <div className="reindex__trs">
              <label htmlFor={trsId}>TRS fajl</label>
              <input
                id={trsId}
                value={trsPath}
                onChange={(e) => setTrsPath(e.target.value)}
                placeholder="Putanja do baze podataka gde se nalazi oštećeni (*.TRS) fajl"
                maxLength={260}
                autoComplete="off"
              />
              <LookupButton label="Izaberi TRS fajl" onClick={notYet} />
            </div>
            <div className="reindex__repair-buttons">
              <button type="button" className="reindex__button" onClick={notYet}>
                <span aria-hidden="true">🔄</span> Prekini transakciju
              </button>
              <button type="button" className="reindex__button" onClick={notYet}>
                <span aria-hidden="true">🔄</span> Oslobodi slogove transakciju
              </button>
            </div>
          </div>
        </div>
      </main>

      <ScreenFooter />
    </div>
  )
}
