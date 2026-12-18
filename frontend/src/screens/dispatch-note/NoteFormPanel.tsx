import { useId, type FormEvent } from 'react'
import { DateField } from '../../components/DateField'
import { TextField } from '../../components/FormFields'
import { ActionButton, StatusLine, type Status } from '../../components/ScreenChrome'
import type { NoteDraft } from './draft'

// Unos otpremnice, left: the dispatch note's header (customer, date, driver,
// vehicle, loading) and SNIMI; labels as in the old app.

const NOTE_PLACEHOLDER = 'Pri izradi otpremnice obavezno navesti brojeve paleta koje su izdate'

interface NoteFormPanelProps {
  draft: NoteDraft
  onChange: (draft: NoteDraft) => void
  /** Remounts the date field when another note is loaded. */
  generation: number
  onSave: () => void
  status: Status | null
}

export function NoteFormPanel({ draft, onChange, generation, onSave, status }: NoteFormPanelProps) {
  const ids = { date: useId(), note: useId() }
  const set = (field: keyof NoteDraft) => (value: string) => onChange({ ...draft, [field]: value })
  const text = (label: string, field: keyof NoteDraft, maxLength: number, className?: string) => (
    <TextField label={label} value={draft[field]} onChange={set(field)} maxLength={maxLength} className={className} />
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSave()
  }

  return (
    <form className="dispatch-note__panel" onSubmit={submit}>
      <div className="dispatch-note__fields">
        <TextField
          label="Otpremnica broj:"
          value={draft.number}
          onChange={set('number')}
          className="dispatch-note__number"
          inputMode="numeric"
          numeric
          maxLength={9}
        />
        {text('Ime kupca', 'customerName', 100, 'dispatch-note__above')}
        {text('Adresa i mesto kupca', 'customerAddress', 150, 'dispatch-note__above')}
        {text('PIB', 'taxId', 13, 'dispatch-note__short dispatch-note__centered')}
        <div className="form-field dispatch-note__gap">
          <label htmlFor={ids.date}>Datum otpremnice</label>
          <span className="form-field__input">
            <DateField key={generation} id={ids.date} value={draft.date} onChange={set('date')} />
          </span>
        </div>
        {text('Vozac ime', 'driverName', 50, 'dispatch-note__gap')}
        {text('Broj l.k.', 'driverIdCard', 20)}
        {text('Vozilo registracija', 'vehicle', 20)}
        {text('Prikolica', 'trailer', 20)}
        <TextField
          label="Utovarna temperatura"
          value={draft.loadingTemperature}
          onChange={set('loadingTemperature')}
          className="dispatch-note__temperature dispatch-note__gap"
          amount
          signed
          maxLength={8}
          after={<span className="dispatch-note__unit">C°</span>}
        />
        {text('Mesto utovara', 'loadingPlace', 50)}
        {text('Mesto istovara', 'unloadingPlace', 50)}
        <label htmlFor={ids.note} className="dispatch-note__note-label">
          Napomena
        </label>
        <textarea
          id={ids.note}
          className="dispatch-note__note"
          value={draft.note}
          onChange={(e) => set('note')(e.target.value)}
          placeholder={NOTE_PLACEHOLDER}
          maxLength={500}
        />
      </div>
      <div className="dispatch-note__save">
        <ActionButton icon="✔" label="SNIMI" type="submit" primary />
      </div>
      <StatusLine status={status} />
    </form>
  )
}
