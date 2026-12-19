import { useId } from 'react'
import { PURCHASE_POINTS } from './sampleData'

// The "Otkupno mesto" dropdown of the report parameters, with the sample
// purchase points. `stacked`: label above the dropdown (as in the bubble).

interface PurchasePointSelectProps {
  value: number
  onChange: (id: number) => void
  stacked?: boolean
}

export function PurchasePointSelect({ value, onChange, stacked }: PurchasePointSelectProps) {
  const id = useId()
  return (
    <div className={`reports__point${stacked ? ' reports__point--stacked' : ''}`}>
      <label htmlFor={id}>Otkupno mesto</label>
      <select id={id} value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {PURCHASE_POINTS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  )
}
