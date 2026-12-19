import { useState } from 'react'
import { DataGrid } from '../../components/DataGrid'
import { PREVIEW_MESSAGE } from '../../components/PreviewNotice'
import { StatusLine, type Status } from '../../components/ScreenChrome'
import { formatGridDate } from '../../utils/formatDate'
import { itemKey, NOTE_COLUMNS, noteKey, reviewItemColumns } from './columns'
import { SAMPLE_NOTES, type DispatchNote } from './sampleData'

// Tab "Pregled otpremnice": the selected note's Kupac / BROJ / Datum /
// Napomena on top, every note (left) and the selected note's items (right).

interface ReviewTabProps {
  selected: DispatchNote | null
  onSelect: (n: DispatchNote) => void
  /** Double-click / Enter: open the note in Unos otpremnice. */
  onOpen: (n: DispatchNote) => void
  /** Also shows the toolbar's messages (Brisanje, Štampa). */
  status: Status | null
  setStatus: (status: Status | null) => void
}

/** A read-only value in a thin box, as in the old app. */
const Value = ({ label, value, className }: { label: string; value: string; className?: string }) => (
  <div className={`dispatch-note__value${className ? ` ${className}` : ''}`}>
    <span className="dispatch-note__value-label">{label}</span>
    <output aria-label={label.replace(':', '')}>{value}</output>
  </div>
)

export function ReviewTab({ selected, onSelect, onOpen, status, setStatus }: ReviewTabProps) {
  const [itemKeySelected, setItemKeySelected] = useState<string | null>(null)
  const onMessage = (kind: 'info' | 'error', text: string) => setStatus({ kind, text })
  const items = selected?.items ?? []
  const itemColumns = reviewItemColumns(() => items)

  return (
    <div className="dispatch-note__review">
      <div className="dispatch-note__summary">
        <Value label="Kupac:" value={selected?.customerName ?? ''} className="dispatch-note__value--customer" />
        <div className="dispatch-note__summary-middle">
          <Value label="BROJ:" value={selected ? String(selected.number) : ''} />
          <Value label="Datum:" value={selected ? formatGridDate(selected.date) : ''} />
        </div>
        <Value label="Napomena:" value={selected?.note ?? ''} className="dispatch-note__value--note" />
      </div>

      <StatusLine status={status} />

      <div className="dispatch-note__review-row">
        <section className="screen__grid dispatch-note__grid--notes" aria-label="Otpremnice">
          <DataGrid
            label="Otpremnice"
            dark
            columns={NOTE_COLUMNS}
            rows={SAMPLE_NOTES}
            getRowKey={noteKey}
            selectedKey={selected ? noteKey(selected) : null}
            onSelect={(n) => {
              onSelect(n)
              setItemKeySelected(null)
            }}
            onActivate={onOpen}
            exportName="otpremnice"
            xmlNames={{ root: 'dispatchNotes', row: 'dispatchNote' }}
            onPrint={() => onMessage('info', PREVIEW_MESSAGE)}
            onMessage={onMessage}
          />
        </section>

        <section className="screen__grid dispatch-note__grid--review-items" aria-label="Stavke otpremnice">
          <DataGrid
            label="Stavke otpremnice"
            detail
            columns={itemColumns}
            rows={items}
            getRowKey={itemKey}
            selectedKey={itemKeySelected}
            onSelect={(it) => setItemKeySelected(itemKey(it))}
            exportName="stavke-otpremnice"
            xmlNames={{ root: 'dispatchNoteItems', row: 'item' }}
            onPrint={() => onMessage('info', PREVIEW_MESSAGE)}
            onMessage={onMessage}
          />
        </section>
      </div>
    </div>
  )
}
