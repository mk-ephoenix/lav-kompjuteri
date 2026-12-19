import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { DateField } from '../components/DateField'
import { TextField } from '../components/FormFields'
import { PREVIEW_MESSAGE, PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, StatusLine, ToolbarButton, type Status } from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { usePrintJob } from '../hooks/usePrintJob'
import { ColdStorageLogPrintout } from './cold-storage-log/ColdStorageLogPrintout'
import { SAMPLE_LOG, SAMPLE_REQUISITION, type ColdStorageLogDraft } from './cold-storage-log/sampleData'
import './ColdStorageLogScreen.css'

// Spec: docs/screens/cold-storage-log/DESCRIPTION.md and the screenshot next to it.
// UI preview: the form can be typed into; Štampaj prints it with sample
// `TREBOVANO IZ KOMORE` rows. There is nothing to save (PREVIEW_MESSAGE on Enter).

export function ColdStorageLogScreen({ onBack }: { onBack: () => void }) {
  const [draft, setDraft] = useState<ColdStorageLogDraft>(SAMPLE_LOG)
  const [status, setStatus] = useState<Status | null>(null)
  const ids = { date: useId(), type: useId(), details: useId() }

  const set = <K extends keyof ColdStorageLogDraft>(key: K) => (value: ColdStorageLogDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))
  const notYet = () => setStatus({ kind: 'info', text: PREVIEW_MESSAGE })
  const [printJob, print] = usePrintJob<ReactNode>()
  const printLog = () => {
    setStatus(null)
    print(<ColdStorageLogPrintout log={draft} rows={SAMPLE_REQUISITION} />)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    notYet()
  }

  return (
    <div className="screen cold-log">
      <ScreenHeader icon="📄" title="Dnevna evidencija rada hladnjače">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon="🖨️" label="Štampaj" onClick={printLog} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <main className="screen__main cold-log__main">
        <form className="cold-log__panel" aria-label="Dnevna evidencija" onSubmit={submit}>
          <TextField label="Smena" value={draft.shift} onChange={set('shift')} maxLength={10} className="cold-log__short" />
          <TextField
            label="Broj radnog naloga"
            value={draft.workOrderNumber}
            onChange={set('workOrderNumber')}
            maxLength={20}
            className="cold-log__short"
          />
          <div className="form-field cold-log__short">
            <label htmlFor={ids.date}>Datum</label>
            <span className="form-field__input">
              <DateField id={ids.date} value={draft.date} onChange={set('date')} />
            </span>
          </div>

          <label htmlFor={ids.type} className="cold-log__above">
            Vrsta zastoja
          </label>
          <input
            id={ids.type}
            className="cold-log__wide"
            value={draft.downtimeType}
            onChange={(e) => set('downtimeType')(e.target.value)}
            maxLength={100}
            autoComplete="off"
          />

          <label htmlFor={ids.details} className="cold-log__above">
            Vreme, opis i razlozi zastoja
          </label>
          <textarea
            id={ids.details}
            className="cold-log__wide"
            rows={8}
            value={draft.downtimeDetails}
            onChange={(e) => set('downtimeDetails')(e.target.value)}
            maxLength={2000}
          />
        </form>

        <div className="cold-log__status">
          <StatusLine status={status} />
        </div>
      </main>

      <ScreenFooter />
      <section className="screen__print">{printJob}</section>
    </div>
  )
}
