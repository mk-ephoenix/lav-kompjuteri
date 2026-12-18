import { useId } from 'react'
import './FilterBar.css'

// Radio buttons in a framed bar above a grid that decide which rows it shows
// (and what Štampaj prints), e.g. Sve / Gajbe / Ambalaža zamrznute robe.

export interface FilterOption<F extends string> {
  id: F
  label: string
}

interface FilterBarProps<F extends string> {
  options: readonly FilterOption<F>[]
  value: F
  onChange: (value: F) => void
  className?: string
}

export function FilterBar<F extends string>({ options, value, onChange, className }: FilterBarProps<F>) {
  const name = useId()
  return (
    <fieldset className={`filter-bar${className ? ` ${className}` : ''}`}>
      <legend className="visually-hidden">Prikaz</legend>
      {options.map((o) => (
        <label key={o.id}>
          <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
          {o.label}
        </label>
      ))}
    </fieldset>
  )
}
