import { useState, type Ref } from 'react'
import { addFreezingPallet, removeFreezingPallet } from '../../api/freezing'
import { DataGrid } from '../../components/DataGrid'
import { ActionButton, ScreenGrid, StatusLine } from '../../components/ScreenChrome'
import { errorMessage, SAVE_FAILED } from '../../hooks/useRecordList'
import type { useLoadedList } from '../../hooks/useLoadedList'
import type { Pallet } from '../../types/freezing'
import { FORMED_COLUMNS, FROZEN_COLUMNS, PALLET_TOTALS, palletKey } from './columns'
import { FreezingFormPanel } from './FreezingFormPanel'
import type { FreezingForm } from './useFreezingForm'

// Tab "Unos zamrzavanja": the form, "Formirane palete", the Dodaj / Skini
// buttons (with Novo zamrzavanje under them) and "Palete za zamrzavanje".

export type PalletList = ReturnType<typeof useLoadedList<Pallet>>

export const PALLETS_FAILED = 'Palete nisu učitane.'
const SAVE_FIRST = 'Najpre snimite zamrzavanje.'

/** The pallets of a freezing, as Go lists them. */
const byId = (a: Pallet, b: Pallet) => a.id - b.id
/** "Formirane palete", as Go lists them. */
const byDateThenId = (a: Pallet, b: Pallet) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1)

interface EntryTabProps {
  form: FreezingForm
  /** "Formirane palete": the pallets on no freezing. */
  formed: PalletList
  /** The pallets on the saved freezing in the form (empty for a new one). */
  pallets: PalletList
  tunnelRef: Ref<HTMLInputElement>
  onNew: () => void
  /** A grid's "Print...". */
  onPrintPallets: (title: string, rows: Pallet[], frozen: boolean) => void
}

export function EntryTab({ form, formed, pallets, tunnelRef, onNew, onPrintPallets }: EntryTabProps) {
  const { list, saved } = form
  const [formedKey, setFormedKey] = useState<string | null>(null)
  const [palletKeyOnFreezing, setPalletKeyOnFreezing] = useState<string | null>(null)
  const [moving, setMoving] = useState(false)

  const selectedFormed = formed.items.find((p) => palletKey(p) === formedKey) ?? null
  const selectedPallet = pallets.items.find((p) => palletKey(p) === palletKeyOnFreezing) ?? null
  const locked = moving || list.busy || saved === null

  /** Dodaj (add) or Skini (remove) one pallet; saved at once. */
  const move = async (pallet: Pallet | null, add: boolean) => {
    if (moving || list.busy) return
    if (saved === null) {
      list.setStatus({ kind: 'error', text: SAVE_FIRST })
      return
    }
    if (!pallet) return
    setMoving(true)
    try {
      // The row moves from one list to the other in place, so both grids keep
      // their sorting, searches, scroll position and focus.
      if (add) {
        const moved = await addFreezingPallet(saved.id, pallet.id)
        formed.update((items) => items.filter((p) => p.id !== moved.id))
        pallets.update((items) => [...items.filter((p) => p.id !== moved.id), moved].sort(byId))
        setPalletKeyOnFreezing(palletKey(moved))
      } else {
        const moved = await removeFreezingPallet(saved.id, pallet.id)
        pallets.update((items) => items.filter((p) => p.id !== moved.id))
        formed.update((items) => [...items.filter((p) => p.id !== moved.id), moved].sort(byDateThenId))
        setFormedKey(palletKey(moved))
      }
      list.setStatus({ kind: 'info', text: add ? 'Paleta je dodata.' : 'Paleta je skinuta.' })
    } catch (err) {
      list.setStatus({ kind: 'error', text: errorMessage(err, SAVE_FAILED) })
    } finally {
      setMoving(false)
    }
  }

  const gridMessage = (kind: 'info' | 'error', text: string) => list.setStatus({ kind, text })

  return (
    <div className="freezing__row">
      <form className="freezing__form" aria-label="Zamrzavanje" onSubmit={list.save}>
        <FreezingFormPanel form={form} tunnelRef={tunnelRef} />
        <div className="freezing__actions">
          <ActionButton icon="✔" label="Snimi" type="submit" primary disabled={list.busy || !list.ready} />
          <StatusLine status={list.status} />
        </div>
        {list.loadState === 'error' && (
          <p className="freezing__load-error" role="alert">
            Zamrzavanja nisu učitana.{' '}
            <button type="button" onClick={list.retryLoad}>
              Pokušaj ponovo
            </button>
          </p>
        )}
      </form>

      <section className="freezing__pallets freezing__pallets--formed" aria-label="Formirane palete">
        <h2 className="freezing__grid-title">Formirane palete</h2>
        <ScreenGrid loadState={formed.loadState} errorText={formed.errorText} onRetry={formed.retry}>
          <DataGrid
            label="Formirane palete"
            columns={FORMED_COLUMNS}
            rows={formed.items}
            getRowKey={palletKey}
            selectedKey={formedKey}
            onSelect={(p) => setFormedKey(palletKey(p))}
            onActivate={(p) => {
              setFormedKey(palletKey(p))
              void move(p, true)
            }}
            exportName="palete"
            xmlNames={{ root: 'pallets', row: 'pallet' }}
            onPrint={(rows) => onPrintPallets('Formirane palete', rows, false)}
            onMessage={gridMessage}
          />
        </ScreenGrid>
      </section>

      <div className="freezing__moves">
        <span className="freezing__move-slot" title={saved === null ? SAVE_FIRST : undefined}>
          <button
            type="button"
            className="screen__action freezing__move"
            onClick={() => void move(selectedFormed, true)}
            disabled={locked || selectedFormed === null}
          >
            <span className="screen__action-icon" aria-hidden="true">
              ➡
            </span>
            Dodaj
          </button>
        </span>
        <span className="freezing__move-slot" title={saved === null ? SAVE_FIRST : undefined}>
          <button
            type="button"
            className="screen__action freezing__move"
            onClick={() => void move(selectedPallet, false)}
            disabled={locked || selectedPallet === null}
          >
            <span className="screen__action-icon" aria-hidden="true">
              ⬅
            </span>
            Skini
          </button>
        </span>
        <ActionButton icon="📄" label="Novo zamrzavanje" onClick={onNew} disabled={list.busy || moving || !list.ready} />
      </div>

      <section className="freezing__pallets freezing__pallets--frozen" aria-label="Palete za zamrzavanje">
        <h2 className="freezing__grid-title">Palete za zamrzavanje</h2>
        <ScreenGrid loadState={pallets.loadState} errorText={pallets.errorText} onRetry={pallets.retry}>
          <DataGrid
            label="Palete za zamrzavanje"
            detail
            columns={FROZEN_COLUMNS}
            rows={pallets.items}
            getRowKey={palletKey}
            selectedKey={palletKeyOnFreezing}
            onSelect={(p) => setPalletKeyOnFreezing(palletKey(p))}
            onActivate={(p) => {
              setPalletKeyOnFreezing(palletKey(p))
              void move(p, false)
            }}
            exportName="palete"
            xmlNames={{ root: 'pallets', row: 'pallet' }}
            onPrint={(rows) => onPrintPallets('Palete za zamrzavanje', rows, true)}
            onMessage={gridMessage}
            totals={PALLET_TOTALS}
          />
        </ScreenGrid>
      </section>
    </div>
  )
}
