import { useState, type FormEvent } from 'react'
import { DataGrid, type GridColumn } from '../components/DataGrid'
import { TextField } from '../components/FormFields'
import { PREVIEW_MESSAGE, PreviewNotice } from '../components/PreviewNotice'
import { ScreenFooter, ScreenHeader, StatusLine, ToolbarButton, type Status } from '../components/ScreenChrome'
import { ArrowBallIcon, BackArrowIcon } from '../components/TileIcons'
import { formatGridDate } from '../utils/formatDate'
import {
  SAMPLE_PALLETS,
  SAMPLE_PRODUCER_DETAILS,
  SAMPLE_PRODUCERS,
  SAMPLE_SHEET_NUMBER,
  type ProducerDetails,
  type TracedPallet,
  type TracedProducer,
} from './traceability/sampleData'
import './TraceabilityScreen.css'

// Spec: docs/screens/traceability/DESCRIPTION.md and the screenshot next to it.
// UI PREVIEW (COMMON.md, "UI Previews"): sample rows, no bindings. Sledi and
// Štampaj show PREVIEW_MESSAGE; selecting rows walks the sample data
// pallet sheet → frozen pallets → producers → PROIZVOĐAČ.

const dateSort = (iso: string) => (iso === '' ? 0 : Date.parse(iso))

const PALLET_COLUMNS: GridColumn<TracedPallet>[] = [
  { id: 'pallet', label: 'Paleta', width: 105, value: (p) => p.pallet },
  {
    id: 'date',
    label: 'Datum',
    width: 110,
    align: 'right',
    value: (p) => formatGridDate(p.date),
    sortValue: (p) => dateSort(p.date),
  },
]

const PRODUCER_COLUMNS: GridColumn<TracedProducer>[] = [
  { id: 'supplierCode', label: 'Sifra', width: 75, align: 'right', value: (p) => p.supplierCode },
  { id: 'name', label: 'Ime', width: 250, value: (p) => p.name },
  { id: 'receiptNoteNumber', label: 'BROJ OL', width: 75, align: 'right', value: (p) => p.receiptNoteNumber },
  {
    id: 'date',
    label: 'DATUM',
    width: 95,
    align: 'right',
    value: (p) => formatGridDate(p.date),
    sortValue: (p) => dateSort(p.date),
  },
]

const producerKey = (p: TracedProducer) => `${p.pallet}|${p.supplierCode}|${p.receiptNoteNumber}`

/** The PROIZVOĐAČ box's fields, labels as in the old app. */
const DETAIL_FIELDS: readonly { label: string; field: keyof ProducerDetails }[] = [
  { label: 'Ime', field: 'name' },
  { label: 'Adresa', field: 'address' },
  { label: 'Mesto', field: 'city' },
  { label: 'Resenje', field: 'decisionNumber' },
  { label: 'Maticni broj', field: 'registrationNumber' },
  { label: 'Tekuci racun', field: 'bankAccount' },
  { label: 'Pib', field: 'taxId' },
  { label: 'Telefon', field: 'phone' },
]

const Arrow = () => (
  <div className="traceability__arrow" aria-hidden="true">
    <span className="traceability__arrow-bars" />
    <span className="traceability__arrow-head" />
  </div>
)

interface TraceabilityScreenProps {
  onBack: () => void
}

export function TraceabilityScreen({ onBack }: TraceabilityScreenProps) {
  const [sheetNumber, setSheetNumber] = useState(SAMPLE_SHEET_NUMBER)
  const [status, setStatus] = useState<Status | null>(null)
  const [palletKey, setPalletKey] = useState<string | null>(SAMPLE_PALLETS[0]?.pallet ?? null)
  const [producer, setProducer] = useState<TracedProducer | null>(null)
  const notYet = () => setStatus({ kind: 'info', text: PREVIEW_MESSAGE })
  const onMessage = (kind: 'info' | 'error', text: string) => setStatus({ kind, text })

  const producers = SAMPLE_PRODUCERS.filter((p) => p.pallet === palletKey)
  const details = SAMPLE_PRODUCER_DETAILS.find((d) => d.code === producer?.supplierCode) ?? null

  const trace = (e: FormEvent) => {
    e.preventDefault()
    notYet()
  }

  return (
    <div className="screen traceability">
      <ScreenHeader icon={<ArrowBallIcon />} title="Sledljivost">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon="🖨️" label="Štampaj" onClick={notYet} />
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <main className="screen__main traceability__main">
        <form className="traceability__search" onSubmit={trace}>
          <span className="traceability__boxes" aria-hidden="true">
            📦
          </span>
          <div className="traceability__search-field">
            <TextField
              label="Paletni list robe"
              value={sheetNumber}
              onChange={setSheetNumber}
              maxLength={20}
            />
          </div>
          <button type="submit" className="traceability__trace">
            <span aria-hidden="true">🔎</span>
            Sledi
          </button>
          <StatusLine status={status} />
        </form>

        <div className="traceability__row">
          <section className="traceability__column traceability__column--pallets" aria-label="Lista zamrznutih paleta">
            <p className="traceability__picture" aria-hidden="true">
              ⬇ ❄️
            </p>
            <h2 className="traceability__title">Lista zamrznutih paleta</h2>
            <div className="screen__grid">
              <DataGrid
                label="Lista zamrznutih paleta"
                detail
                columns={PALLET_COLUMNS}
                rows={SAMPLE_PALLETS}
                getRowKey={(p) => p.pallet}
                selectedKey={palletKey}
                onSelect={(p) => {
                  setPalletKey(p.pallet)
                  setProducer(null)
                }}
                exportName="zamrznute-palete"
                xmlNames={{ root: 'pallets', row: 'pallet' }}
                onPrint={notYet}
                onMessage={onMessage}
              />
            </div>
          </section>

          <Arrow />

          <section className="traceability__column traceability__column--producers" aria-label="Lista proizvođača">
            <p className="traceability__picture" aria-hidden="true">
              👥
            </p>
            <h2 className="traceability__title">Lista proizvođača</h2>
            <div className="screen__grid">
              <DataGrid
                label="Lista proizvođača"
                detail
                columns={PRODUCER_COLUMNS}
                rows={producers}
                getRowKey={producerKey}
                selectedKey={producer ? producerKey(producer) : null}
                onSelect={setProducer}
                exportName="proizvodjaci"
                xmlNames={{ root: 'producers', row: 'producer' }}
                onPrint={notYet}
                onMessage={onMessage}
              />
            </div>
          </section>

          <Arrow />

          <section className="traceability__producer-column" aria-label="Proizvođač">
            <p className="traceability__picture" aria-hidden="true">
              🪪
            </p>
            <fieldset className="traceability__producer">
              <legend>PROIZVOĐAČ</legend>
              <TextField
                label="Sifra dobavljača"
                value={details?.code ?? ''}
                onChange={() => undefined}
                className="traceability__code"
                numeric
                disabled
              />
              {DETAIL_FIELDS.map(({ label, field }) => (
                <TextField
                  key={field}
                  label={label}
                  value={details?.[field] ?? ''}
                  onChange={() => undefined}
                  disabled
                />
              ))}
            </fieldset>
          </section>
        </div>
      </main>

      <ScreenFooter />
    </div>
  )
}
