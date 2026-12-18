import { useId, type Ref } from 'react'
import { DateField } from '../../components/DateField'
import { TextField } from '../../components/FormFields'
import { amountInputHandlers } from '../../utils/amountInput'
import type { FreezingDraft } from './draft'
import type { FreezingForm } from './useFreezingForm'

// The Zamrzavanje form panel: Broj tunela / Broj zamrzavanja, then the framed
// boxes UKLJUČENJE, ISKLJUČENJE and OTAPANJE (labels as in the old app).

const PERSON_MAX = 50

const Unit = ({ children }: { children: string }) => (
  <span className="freezing__unit" aria-hidden="true">
    {children}
  </span>
)

interface FreezingFormPanelProps {
  form: FreezingForm
  tunnelRef: Ref<HTMLInputElement>
}

export function FreezingFormPanel({ form, tunnelRef }: FreezingFormPanelProps) {
  const { draft, setDraft } = form.list
  const { generation } = form
  const ids = { onDate: useId(), offDate: useId(), goods: useId() }
  /** onChange for one field of the draft. */
  const set = (field: Exclude<keyof FreezingDraft, 'offDateInvalid'>) => (value: string) => setDraft((d) => ({ ...d, [field]: value }))

  const time = (label: string, field: 'onTime' | 'offTime' | 'thawStart' | 'thawEnd') => (
    <TextField
      label={label}
      value={draft[field]}
      onChange={set(field)}
      className="freezing-field--time"
      time
      maxLength={5}
      after={<Unit>h</Unit>}
    />
  )
  const temperature = (label: string, field: 'onTemperature' | 'offTemperature' | 'thawTemperature') => (
    <TextField
      label={label}
      value={draft[field]}
      onChange={set(field)}
      className="freezing-field--temperature"
      amount
      signed
      maxLength={10}
      after={<Unit>C°</Unit>}
    />
  )
  const person = (label: string, field: 'onPerson' | 'offPerson' | 'thawOnPerson' | 'thawOffPerson') => (
    <TextField
      label={label}
      value={draft[field]}
      onChange={set(field)}
      className="freezing-field--person"
      maxLength={PERSON_MAX}
    />
  )

  return (
    <div className="freezing__panel">
      <h2 className="freezing__heading">Zamrzavanje</h2>

      <div className="freezing__top">
        <TextField
          label="Broj tunela"
          value={draft.tunnel}
          onChange={set('tunnel')}
          inputRef={tunnelRef}
          className="freezing-field--tunnel"
          maxLength={10}
        />
        <TextField
          label="Broj zamrzavanja"
          value={draft.number}
          onChange={set('number')}
          className="freezing-field--number"
          inputMode="numeric"
          numeric
          maxLength={9}
        />
      </div>

      <fieldset className="freezing__box">
        <legend>UKLJUČENJE</legend>
        <div className="form-field">
          <label htmlFor={ids.onDate}>Datum uključenja</label>
          <span className="form-field__input">
            <DateField key={generation} id={ids.onDate} value={draft.onDate} onChange={set('onDate')} />
          </span>
        </div>
        {time('Vreme ukljucenja', 'onTime')}
        {temperature('Temperatura ukljucenja', 'onTemperature')}
        {person('Ime i prezime', 'onPerson')}
      </fieldset>

      <fieldset className="freezing__box">
        <legend>ISKLJUČENJE</legend>
        <div className="form-field">
          <label htmlFor={ids.offDate}>Datum iskljucenja</label>
          <span className="form-field__input">
            <DateField
              key={generation}
              id={ids.offDate}
              value={draft.offDate}
              onChange={set('offDate')}
              onValidityChange={(offDateInvalid) => setDraft((d) => ({ ...d, offDateInvalid }))}
            />
          </span>
        </div>
        {time('Vreme iskljucenja', 'offTime')}
        {temperature('Temperatura iskljucenja', 'offTemperature')}
        {person('Ime i prezime', 'offPerson')}
        <div className="form-field form-field--numeric freezing-field--goods">
          <label htmlFor={ids.goods}>Temperatura robe C°</label>
          <span className="form-field__input">
            {(['goodsTemperature1', 'goodsTemperature2', 'goodsTemperature3'] as const).map((field, i) => (
              <input
                key={field}
                id={i === 0 ? ids.goods : undefined}
                aria-label={i === 0 ? undefined : `Temperatura robe ${i + 1}`}
                value={draft[field]}
                onChange={(e) => set(field)(e.target.value)}
                {...amountInputHandlers(set(field), { signed: true })}
                maxLength={10}
                autoComplete="off"
              />
            ))}
          </span>
        </div>
      </fieldset>

      <fieldset className="freezing__box">
        <legend>OTAPANJE</legend>
        {time('Početak', 'thawStart')}
        {time('Završetak', 'thawEnd')}
        {temperature('Temperatura', 'thawTemperature')}
        {person('Uključio', 'thawOnPerson')}
        {person('Isključio', 'thawOffPerson')}
      </fieldset>
    </div>
  )
}
