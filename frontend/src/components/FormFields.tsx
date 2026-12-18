import { useId, type ReactNode, type Ref } from 'react'
import './FormFields.css'

// Label + input pieces of a module screen's form panel (docs/screens/COMMON.md,
// "Form Panel"). Both render as `display: contents`, so the label and the input
// sit directly in the panel's own CSS grid; a screen places them with its
// className (e.g. `grid-column` on `.fruit-field--name .form-field__input`).

interface TextFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  className?: string
  inputRef?: Ref<HTMLInputElement>
  inputMode?: 'decimal' | 'numeric'
  maxLength?: number
  /** Right-aligned input, for numbers. */
  numeric?: boolean
  /** Shown right after the input, e.g. a 🔍 button. */
  after?: ReactNode
}

export function TextField({ label, value, onChange, className, inputRef, inputMode, maxLength, numeric, after }: TextFieldProps) {
  const id = useId()
  return (
    <div className={`form-field${numeric ? ' form-field--numeric' : ''}${className ? ` ${className}` : ''}`}>
      <label htmlFor={id}>{label}</label>
      <span className="form-field__input">
        <input
          id={id}
          ref={inputRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          inputMode={inputMode}
          maxLength={maxLength}
          autoComplete="off"
        />
        {after}
      </span>
    </div>
  )
}

interface CheckFieldProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  className?: string
}

/** A checkbox in a thin framed box, as in the old app. */
export function CheckField({ label, checked, onChange, className }: CheckFieldProps) {
  return (
    <label className={`form-check${className ? ` ${className}` : ''}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

interface LookupButtonProps {
  /** What it picks, for screen readers, e.g. "Izaberi ambalažu". */
  label: string
  onClick: () => void
  disabled?: boolean
}

/** The 🔍 after a field whose value comes from another list (COMMON.md, "Lookup"). */
export function LookupButton({ label, onClick, disabled }: LookupButtonProps) {
  return (
    <button type="button" className="lookup-button" aria-label={label} onClick={onClick} disabled={disabled}>
      🔍
    </button>
  )
}
