import { useId } from 'react'
import { DateField } from '../../components/DateField'
import { TextField } from '../../components/FormFields'
import type { SheetDraft } from './draft'
import { QUALITIES, SAMPLE_FRUITS, SAMPLE_PACKAGING } from './sampleData'

// The framed form of Paletni list (Presipanje): number, date, the pallets
// poured over, fruit, Kvalitet, weights, boxes and bags (labels as in the old app).

interface SheetFormPanelProps {
  draft: SheetDraft
  onChange: (draft: SheetDraft) => void
  /** Remounts the date field when another sheet is loaded. */
  generation: number
}

export function SheetFormPanel({ draft, onChange, generation }: SheetFormPanelProps) {
  const ids = { date: useId(), sources: useId(), fruit: useId(), box: useId(), bag: useId() }
  const set = <K extends keyof SheetDraft>(field: K) => (value: SheetDraft[K]) => onChange({ ...draft, [field]: value })

  /** Kutije / Kese: a packaging dropdown, then N (new) and P (used) counts. */
  const packagingRow = (
    label: string,
    id: string,
    field: 'boxId' | 'bagId',
    newField: 'newBoxes' | 'newBags',
    usedField: 'usedBoxes' | 'usedBags',
  ) => (
    <div className="pallet-sheet__packaging">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={draft[field]} onChange={(e) => set(field)(Number(e.target.value))}>
        {SAMPLE_PACKAGING.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <span aria-hidden="true">N</span>
      <input
        aria-label={`${label} nove`}
        value={draft[newField]}
        onChange={(e) => set(newField)(e.target.value)}
        inputMode="numeric"
        maxLength={6}
        autoComplete="off"
      />
      <span aria-hidden="true">P</span>
      <input
        aria-label={`${label} polovne`}
        value={draft[usedField]}
        onChange={(e) => set(usedField)(e.target.value)}
        inputMode="numeric"
        maxLength={6}
        autoComplete="off"
      />
    </div>
  )

  return (
    <div className="pallet-sheet__panel">
      <div className="pallet-sheet__fields">
        <TextField
          label="Broj paletnog lista"
          value={draft.number}
          onChange={set('number')}
          className="pallet-sheet__number"
          maxLength={20}
        />
        <div className="form-field">
          <label htmlFor={ids.date}>Datum formiranja paletnog lista</label>
          <span className="form-field__input">
            <DateField key={generation} id={ids.date} value={draft.date} onChange={set('date')} />
          </span>
        </div>
      </div>

      <label htmlFor={ids.sources} className="pallet-sheet__above">
        Palete za presipanje
      </label>
      <textarea
        id={ids.sources}
        value={draft.sourcePallets}
        onChange={(e) => set('sourcePallets')(e.target.value)}
        maxLength={200}
        rows={2}
      />

      <div className="pallet-sheet__fruit">
        <label htmlFor={ids.fruit}>Naziv robe</label>
        <select id={ids.fruit} value={draft.fruitId} onChange={(e) => set('fruitId')(Number(e.target.value))}>
          {SAMPLE_FRUITS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="pallet-sheet__quality">
        <legend>Kvalitet</legend>
        {QUALITIES.map((q) => (
          <label key={q}>
            <input type="radio" name="pallet-sheet-quality" checked={draft.quality === q} onChange={() => set('quality')(q)} />
            {q}
          </label>
        ))}
      </fieldset>

      <div className="pallet-sheet__fields pallet-sheet__weights">
        <TextField label="Težina ram palete" value={draft.palletWeight} onChange={set('palletWeight')} amount maxLength={12} />
        <TextField label="Bruto tezina" value={draft.gross} onChange={set('gross')} amount maxLength={12} />
      </div>

      {packagingRow('Kutije', ids.box, 'boxId', 'newBoxes', 'usedBoxes')}
      {packagingRow('Kese', ids.bag, 'bagId', 'newBags', 'usedBags')}
    </div>
  )
}
