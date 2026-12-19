import { useId } from 'react'
import { DateField } from '../../components/DateField'
import { TextField } from '../../components/FormFields'
import { ActionButton } from '../../components/ScreenChrome'
import type { InvoiceDraft } from './useInvoiceEntry'

// "Unos računa", left: the invoice header (buyer, dates, transport) and SNIMI,
// labels as in the old app.

type TextKey = Exclude<keyof InvoiceDraft, 'number' | 'date' | 'turnoverDate' | 'dueDate'>
type DateKey = 'date' | 'turnoverDate' | 'dueDate'

interface InvoiceFormPanelProps {
  draft: InvoiceDraft
  onChange: (field: keyof InvoiceDraft, value: string) => void
  onSave: () => void
}

/** A label above a full-width input (Ime kupca, Adresa i mesto kupca). */
function StackedField({ label, value, onChange, maxLength }: { label: string; value: string; onChange: (v: string) => void; maxLength: number }) {
  const id = useId()
  return (
    <div className="invoice__stacked">
      <label htmlFor={id}>{label}</label>
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} maxLength={maxLength} autoComplete="off" />
    </div>
  )
}

const DATES: readonly { field: DateKey; label: string }[] = [
  { field: 'date', label: 'Datum računa' },
  { field: 'turnoverDate', label: 'DPO' },
  { field: 'dueDate', label: 'Valuta' },
]

const TRANSPORT: readonly { field: TextKey; label: string; maxLength: number }[] = [
  { field: 'idCardNumber', label: 'Broj l.k.', maxLength: 20 },
  { field: 'unloadingPlace', label: 'Mesto istovara', maxLength: 50 },
  { field: 'trailer', label: 'Prikolica', maxLength: 20 },
  { field: 'loadingTemperature', label: 'Utovarna temperatura', maxLength: 20 },
  { field: 'loadingPlace', label: 'Mesto utovara', maxLength: 50 },
  { field: 'driver', label: 'Vozac ime', maxLength: 50 },
  { field: 'vehicle', label: 'Vozilo registracija', maxLength: 20 },
]

export function InvoiceFormPanel({ draft, onChange, onSave }: InvoiceFormPanelProps) {
  const ids = { number: useId(), note: useId(), dates: [useId(), useId(), useId()] }
  const set = (field: keyof InvoiceDraft) => (value: string) => onChange(field, value)

  return (
    <div className="invoice__panel">
      <div className="invoice__number">
        <label htmlFor={ids.number}>Račun broj:</label>
        {/* Assigned when the invoice is saved (TODO: confirm), so not typed. */}
        <input id={ids.number} value={draft.number} readOnly tabIndex={-1} />
      </div>

      <StackedField label="Ime kupca" value={draft.customerName} onChange={set('customerName')} maxLength={80} />
      <StackedField label="Adresa i mesto kupca" value={draft.customerAddress} onChange={set('customerAddress')} maxLength={100} />

      <div className="invoice__fields">
        <TextField label="PIB" value={draft.taxId} onChange={set('taxId')} inputMode="numeric" maxLength={13} className="invoice-field--tax-id" />
      </div>

      <div className="invoice__dates">
        {DATES.map((d, i) => (
          <div key={d.field} className="invoice__date">
            <label htmlFor={ids.dates[i]}>{d.label}</label>
            <DateField id={ids.dates[i]} value={draft[d.field]} onChange={set(d.field)} />
          </div>
        ))}
      </div>

      <div className="invoice__fields">
        {TRANSPORT.map((f) => (
          <TextField key={f.field} label={f.label} value={draft[f.field]} onChange={set(f.field)} maxLength={f.maxLength} />
        ))}
      </div>

      <div className="invoice__stacked">
        <label htmlFor={ids.note}>Napomena</label>
        <textarea
          id={ids.note}
          value={draft.note}
          onChange={(e) => onChange('note', e.target.value)}
          placeholder="Pri izradi otpremnice obavezno navesti brojeve paleta koje su izdate"
          maxLength={500}
          rows={3}
        />
      </div>

      <div className="invoice__save">
        <ActionButton icon="✔" label="SNIMI" onClick={onSave} primary />
      </div>
    </div>
  )
}
