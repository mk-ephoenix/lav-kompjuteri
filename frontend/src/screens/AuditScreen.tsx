import { useState } from 'react'
import { PREVIEW_MESSAGE, PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, StatusLine, ToolbarButton, type Status } from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { useProgressAnimation } from '../hooks/useProgressAnimation'
import { Gauge } from './audit/Gauge'
import './AuditScreen.css'

// Spec: docs/screens/audit/DESCRIPTION.md and the screenshots next to it.
// UI preview: Uradi reviziju runs the needle from 0 to 100 (pretend
// progress), then reports PREVIEW_MESSAGE.

export function AuditScreen({ onBack }: { onBack: () => void }) {
  const [status, setStatus] = useState<Status | null>(null)
  const progress = useProgressAnimation()
  const percent = Math.round(progress.value)

  const run = () => {
    setStatus(null)
    progress.start(() => setStatus({ kind: 'info', text: PREVIEW_MESSAGE }))
  }

  return (
    <div className="screen audit">
      <ScreenHeader icon="🔎" title="Revizija">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <main className="screen__main audit__main">
        <Gauge value={progress.value} label={`Napredak revizije: ${percent} %`} />
        <button
          type="button"
          className="audit__run"
          onClick={run}
          disabled={progress.running}
        >
          Uradi reviziju
        </button>
        <StatusLine status={status} />
      </main>

      <ScreenFooter />
    </div>
  )
}
