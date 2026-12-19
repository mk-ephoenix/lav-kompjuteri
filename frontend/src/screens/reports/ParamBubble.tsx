import { useId, type CSSProperties } from 'react'
import { DateField } from '../../components/DateField'
import { FilterBar } from '../../components/FilterBar'
import { LookupButton } from '../../components/FormFields'
import { PurchasePointSelect } from './PurchasePointSelect'
import { findSupplier } from './sampleData'
import { KIND_OPTIONS, type SupplierKind } from './summaries'

// The speech-bubble panel to the right of the main report buttons, pointing
// at the chosen button, with that report's parameters (DESCRIPTION.md,
// "Main reports"). Stanje dobavljača has no bubble.

export type BubbleReport = 'goods' | 'financial' | 'supplier-ledger'

export interface Period {
  /** "YYYY-MM-DD" */
  from: string
  to: string
}

export interface ReportParams {
  periods: Record<BubbleReport, Period>
  kind: SupplierKind
  purchasePointId: number
  supplierCode: string
}

interface ParamBubbleProps {
  report: BubbleReport
  /** Distance from the top of the button column to the chosen button's middle, in px. */
  pointAt: number
  params: ReportParams
  onChange: (params: ReportParams) => void
  onLookup: () => void
}

/** How far the bubble's top sits above the button's middle (its arrow points there). */
const ARROW_OFFSET = 46

export function ParamBubble({ report, pointAt, params, onChange, onLookup }: ParamBubbleProps) {
  const ids = { from: useId(), to: useId(), code: useId() }
  const top = Math.max(0, pointAt - ARROW_OFFSET)
  const style = { '--bubble-top': `${top}px`, '--arrow-y': `${pointAt - top}px` } as CSSProperties
  const period = params.periods[report]
  const setPeriod = (p: Period) => onChange({ ...params, periods: { ...params.periods, [report]: p } })
  const code = params.supplierCode.trim()
  const supplier = findSupplier(code)

  return (
    <section className="reports__bubble" style={style} aria-label="Parametri izveštaja">
      {report === 'supplier-ledger' && (
        <div className="reports__supplier">
          <label htmlFor={ids.code}>Sifra</label>
          <span className="reports__code">
            <input
              id={ids.code}
              value={params.supplierCode}
              onChange={(e) => onChange({ ...params, supplierCode: e.target.value })}
              maxLength={10}
              inputMode="numeric"
              autoComplete="off"
            />
            <LookupButton label="Izaberi dobavljača" onClick={onLookup} />
          </span>
          <p className={supplier ? 'reports__supplier-name' : 'reports__missing'}>
            {supplier ? supplier.name : code !== '' ? 'Nema dobavljača sa tom šifrom.' : ''}
          </p>
        </div>
      )}

      <div className="reports__dates">
        <label htmlFor={ids.from}>Od</label>
        <DateField id={ids.from} value={period.from} onChange={(from) => setPeriod({ ...period, from })} />
        <label htmlFor={ids.to}>do</label>
        <DateField id={ids.to} value={period.to} onChange={(to) => setPeriod({ ...period, to })} />
      </div>

      {report === 'goods' && (
        <>
          <FilterBar
            options={KIND_OPTIONS}
            value={params.kind}
            onChange={(kind) => onChange({ ...params, kind })}
            className="reports__kind reports__kind--stacked"
          />
          <PurchasePointSelect
            value={params.purchasePointId}
            onChange={(purchasePointId) => onChange({ ...params, purchasePointId })}
            stacked
          />
        </>
      )}
    </section>
  )
}
