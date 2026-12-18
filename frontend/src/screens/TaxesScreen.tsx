import { useId, useRef, useState, type FormEvent } from 'react'
import { DataGrid, type GridColumn } from '../components/DataGrid'
import { TextField } from '../components/FormFields'
import { PREVIEW_MESSAGE, PreviewNotice } from '../components/PreviewNotice'
import { ActionButton, ScreenFooter, ScreenHeader, StatusLine, ToolbarButton, type Status } from '../components/ScreenChrome'
import { BackArrowIcon } from '../components/TileIcons'
import { formatDecimal } from '../utils/formatNumber'
import { SAMPLE_TAX_RATES, type TaxLetter, type TaxRate } from './taxes/sampleData'
import './TaxesScreen.css'

// Spec: docs/screens/taxes/DESCRIPTION.md and the screenshot next to it.
// UI preview: sample rows from taxes/sampleData.ts; Snimi / Briši only show
// PREVIEW_MESSAGE. Selecting a row fills the form and Novi clears it.

const LETTERS: readonly { id: TaxLetter; label: string }[] = [
  { id: 'A', label: 'A - ako nije obveznik PDV-a' },
  { id: 'G', label: 'G - oslobodjeno poreza' },
  { id: 'D', label: 'D - ne koristi se' },
  { id: 'Đ', label: 'Đ - opšta stopa' },
  { id: 'E', label: 'E - posebna stopa' },
]

const COLUMNS: GridColumn<TaxRate>[] = [
  { id: 'id', label: 'ID', width: 60, align: 'right', value: (t) => String(t.id), sortValue: (t) => t.id },
  // No width: Naziv artikla takes the rest of the column's width.
  { id: 'description', label: 'Naziv artikla', value: (t) => t.description },
  { id: 'tariff', label: 'Tarifa', width: 80, align: 'right', value: (t) => String(t.tariff), sortValue: (t) => t.tariff },
  { id: 'rate', label: 'Stopa', width: 80, align: 'right', value: (t) => formatDecimal(t.rate), sortValue: (t) => t.rate },
  {
    id: 'farmerRate',
    label: 'Poljopriv.',
    width: 95,
    align: 'right',
    value: (t) => formatDecimal(t.farmerRate),
    sortValue: (t) => t.farmerRate,
  },
  { id: 'letter', label: 'Slovo', width: 65, align: 'center', value: (t) => t.letter },
]

const rowKey = (t: TaxRate) => String(t.id)

interface Draft {
  tariff: string
  description: string
  rate: string
  farmerRate: string
  letter: TaxLetter
}

// As the old screen opens: Tarifa 0, rates 0.00, G selected (TODO: confirm the default letter).
const EMPTY_DRAFT: Draft = { tariff: '0', description: '', rate: '0.00', farmerRate: '0.00', letter: 'G' }

const toDraft = (t: TaxRate): Draft => ({
  tariff: String(t.tariff),
  description: t.description,
  rate: t.rate.toFixed(2),
  farmerRate: t.farmerRate.toFixed(2),
  letter: t.letter,
})

interface TaxesScreenProps {
  onBack: () => void
}

export function TaxesScreen({ onBack }: TaxesScreenProps) {
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const tariffRef = useRef<HTMLInputElement>(null)
  const letterName = useId()

  const set = (field: Exclude<keyof Draft, 'letter'>) => (value: string) => setDraft((d) => ({ ...d, [field]: value }))
  const preview = () => setStatus({ kind: 'info', text: PREVIEW_MESSAGE })

  const startNew = () => {
    setDraft(EMPTY_DRAFT)
    setSelectedKey(null)
    setStatus(null)
    tariffRef.current?.focus()
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    preview()
  }

  return (
    <div className="screen taxes">
      <ScreenHeader icon="🍒" title="Poreske stope">
        <nav className="screen__toolbar" aria-label="Akcije">
          <ToolbarButton icon={<BackArrowIcon />} label="Nazad" onClick={onBack} />
        </nav>
      </ScreenHeader>
      <PreviewNotice />

      <main className="screen__main taxes__main">
        <form className="taxes__form" aria-label="Poreska stopa" onSubmit={submit}>
          <div className="taxes__panel">
            <div className="taxes__fields">
              <TextField
                label="Tarifa"
                value={draft.tariff}
                onChange={set('tariff')}
                inputRef={tariffRef}
                className="taxes-field--tariff"
                inputMode="numeric"
                numeric
                maxLength={5}
              />
              <TextField
                label="Opis"
                value={draft.description}
                onChange={set('description')}
                className="taxes-field--description"
                maxLength={60}
              />
              <TextField label="Poreska stopa" value={draft.rate} onChange={set('rate')} className="taxes-field--rate" amount maxLength={6} />
              <TextField
                label="Stopa za poljoprivrednika"
                value={draft.farmerRate}
                onChange={set('farmerRate')}
                className="taxes-field--farmer"
                amount
                maxLength={6}
              />
            </div>
            <fieldset className="taxes__letters">
              <legend className="visually-hidden">Slovo</legend>
              {LETTERS.map((l) => (
                <label key={l.id}>
                  <input
                    type="radio"
                    name={letterName}
                    checked={draft.letter === l.id}
                    onChange={() => setDraft((d) => ({ ...d, letter: l.id }))}
                  />
                  {l.label}
                </label>
              ))}
            </fieldset>
          </div>

          <div className="screen__actions">
            <ActionButton icon="📄" label="Novi" onClick={startNew} />
            <ActionButton icon="✔" label="Snimi" type="submit" primary />
            <ActionButton icon="✖" label="Briši" onClick={preview} danger />
            <StatusLine status={status} />
          </div>
        </form>

        <div className="screen__grid">
          <DataGrid
            label="Poreske stope"
            columns={COLUMNS}
            rows={SAMPLE_TAX_RATES}
            getRowKey={rowKey}
            selectedKey={selectedKey}
            onSelect={(t) => {
              setSelectedKey(rowKey(t))
              setDraft(toDraft(t))
              setStatus(null)
            }}
            exportName="poreske-stope"
            xmlNames={{ root: 'taxRates', row: 'taxRate' }}
            onPrint={preview}
            onMessage={(kind, text) => setStatus({ kind, text })}
          />
        </div>
      </main>

      <ScreenFooter />
    </div>
  )
}
