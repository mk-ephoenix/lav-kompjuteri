import { useId } from 'react'
import { DateField } from '../../components/DateField'
import { CheckField, TextField } from '../../components/FormFields'
import { ActionButton, StatusLine } from '../../components/ScreenChrome'
import { FRUITS_FAILED, type PalletEntry } from './usePalletEntry'

// "Unos podataka", left: the pallet sheet. A created sheet stays editable
// (its fruit only while it has no items); a sheet on a freezing is locked.

const FRUIT_LOCKED = 'Paletni list ima stavke, pa se vrsta voća ne može promeniti.'

const Unit = ({ children }: { children: string }) => (
  <span className="pallet-forming__unit" aria-hidden="true">
    {children}
  </span>
)

interface PalletPanelProps {
  entry: PalletEntry
  /** The open sheet has items (or they are still loading): its fruit can't change. */
  hasItems: boolean
}

export function PalletPanel({ entry, hasItems }: PalletPanelProps) {
  const { draft, setDraft, open, busy, fruits, frozenText } = entry
  const ids = { fruit: useId(), date: useId() }
  const locked = busy || frozenText !== undefined
  const fruitLocked = open !== null && hasItems

  return (
    <form className="pallet-forming__panel" aria-label="Paletni list" title={frozenText} onSubmit={(e) => void entry.save(e)}>
      <CheckField
        label="Na osnovu vrste voća menjaj broj paletnog lista"
        checked={entry.byFruit}
        onChange={entry.setByFruit}
        className="pallet-forming__by-fruit"
      />

      <div className="pallet-forming__fields">
        <div className="form-field">
          <label htmlFor={ids.fruit}>Vrsta voća</label>
          <span className="form-field__input" title={fruitLocked && !locked ? FRUIT_LOCKED : undefined}>
            <select
              id={ids.fruit}
              value={entry.draftFruitId}
              disabled={locked || fruitLocked || entry.fruitsLoadState !== 'ready'}
              onChange={(e) => entry.setFruit(Number(e.target.value))}
            >
              {entry.draftFruitId === 0 && <option value={0} />}
              {fruits.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </span>
        </div>
        {entry.fruitsLoadState === 'loading' && <p className="pallet-forming__note">Učitavanje…</p>}
        {entry.fruitsLoadState === 'error' && (
          <p className="pallet-forming__note pallet-forming__note--error" role="alert">
            {FRUITS_FAILED}{' '}
            <button type="button" onClick={entry.retryFruits}>
              Pokušaj ponovo
            </button>
          </p>
        )}
      </div>

      <div className="pallet-forming__fields">
        <TextField
          label="Broj paletnog lista"
          value={draft.number}
          onChange={(number) => setDraft((d) => ({ ...d, number }))}
          className="pallet-forming__number"
          maxLength={entry.numberMax}
          disabled={locked}
        />
        <div className="form-field">
          <label htmlFor={ids.date}>Datum</label>
          <span className="form-field__input">
            <DateField
              key={entry.generation}
              id={ids.date}
              value={draft.date}
              onChange={(date) => setDraft((d) => ({ ...d, date }))}
              disabled={locked}
            />
          </span>
        </div>
      </div>

      <div className="pallet-forming__fields">
        <TextField
          label="Težina palete"
          value={draft.palletWeight}
          onChange={(palletWeight) => setDraft((d) => ({ ...d, palletWeight }))}
          className="pallet-forming__mass"
          amount
          maxLength={12}
          disabled={locked}
          after={<Unit>Kg</Unit>}
        />
        <TextField
          label="Broj gajbica"
          value={open ? String(open.crates) : ''}
          onChange={() => undefined}
          className="pallet-forming__mass"
          numeric
          disabled
          after={<Unit>Kom</Unit>}
        />
        <TextField
          label="Bruto težina"
          value={open ? open.gross.toFixed(2) : ''}
          onChange={() => undefined}
          className="pallet-forming__mass"
          numeric
          disabled
          after={<Unit>Kg</Unit>}
        />
      </div>

      <div className="pallet-forming__create">
        <ActionButton
          icon="✔"
          label={open === null ? 'Kreiraj paletni list' : 'Snimi paletni list'}
          type="submit"
          primary
          disabled={locked || fruits.length === 0}
        />
      </div>
      <StatusLine status={entry.status} />

      <div className="pallet-forming__new">
        <ActionButton icon="📄" label="Novi paletni list" onClick={entry.startNew} disabled={busy} />
      </div>
    </form>
  )
}
