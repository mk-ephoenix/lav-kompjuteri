import { useId, type Ref } from 'react'
import { TextField } from '../../components/FormFields'
import type { ItemTab } from './columns'
import type { ItemDraft } from './drafts'
import { SAMPLE_FRUITS, SAMPLE_PACKAGING, type NamedItem } from './sampleData'

// The item panel of the active item tab: Ambalaza (Ambalaža + Količina),
// Rad (four numbers) or Ucinci (Artikli + Količina); labels as in the old app.

interface ItemFormProps {
  tab: ItemTab
  draft: ItemDraft
  onChange: (draft: ItemDraft) => void
  /** The tab's first field, focused by Novi. */
  firstRef: Ref<HTMLSelectElement & HTMLInputElement>
}

export function ItemForm({ tab, draft, onChange, firstRef }: ItemFormProps) {
  const selectId = useId()
  const set = (field: keyof ItemDraft) => (value: string) => onChange({ ...draft, [field]: value })

  const dropdown = (label: string, field: 'packagingId' | 'fruitId', options: NamedItem[]) => (
    <div className="form-field">
      <label htmlFor={selectId}>{label}</label>
      <span className="form-field__input">
        <select id={selectId} ref={firstRef} value={draft[field]} onChange={(e) => set(field)(e.target.value)}>
          <option value="" />
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </span>
    </div>
  )

  return (
    <div className={`work-order__item-panel work-order__item-panel--${tab}`}>
      {tab === 'packaging' && (
        <>
          {dropdown('Ambalaža', 'packagingId', SAMPLE_PACKAGING)}
          <TextField
            label="Količina"
            value={draft.packagingQuantity}
            onChange={set('packagingQuantity')}
            className="work-order__quantity"
            inputMode="numeric"
            numeric
            maxLength={9}
          />
        </>
      )}
      {tab === 'labor' && (
        <>
          <TextField label="Broj radnika" value={draft.workers} onChange={set('workers')} inputRef={firstRef} amount maxLength={10} />
          <TextField label="Cena sata" value={draft.hourlyRate} onChange={set('hourlyRate')} amount maxLength={12} />
          <TextField label="Broj sati" value={draft.hours} onChange={set('hours')} amount maxLength={10} />
          <TextField label="Ukupan broj sati" value={draft.totalHours} onChange={set('totalHours')} amount maxLength={10} />
        </>
      )}
      {tab === 'outputs' && (
        <>
          {dropdown('Artikli', 'fruitId', SAMPLE_FRUITS)}
          <TextField
            label="Količina"
            value={draft.outputQuantity}
            onChange={set('outputQuantity')}
            className="work-order__quantity"
            amount
            maxLength={12}
          />
        </>
      )}
    </div>
  )
}
