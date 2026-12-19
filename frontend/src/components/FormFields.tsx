import { useId, type ReactNode, type Ref } from 'react'
import { amountInputHandlers } from '../utils/amountInput'
import { timeInputHandlers } from '../utils/timeInput'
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
  /** Locked (grey), e.g. a value the app fills in itself. */
  disabled?: boolean
  /**
   * Money (COMMON.md, "Money"): right-aligned, decimal keyboard, whole text
   * selected on entering, rewritten with two decimals on leaving or Enter ("22" -> "22.00").
   */
  amount?: boolean
  /** With `amount`: the value may be negative (e.g. a temperature, "-18" -> "-18.00"). */
  signed?: boolean
  /** A time "hh:mm", completed on leaving or Enter ("830" -> "08:30"); see utils/timeInput.ts. */
  time?: boolean
}

export function TextField({
  label,
  value,
  onChange,
  className,
  inputRef,
  inputMode,
  maxLength,
  numeric,
  after,
  disabled,
  amount,
  signed,
  time,
}: TextFieldProps) {
  const id = useId()
  return (
    <div className={`form-field${numeric || amount ? ' form-field--numeric' : ''}${className ? ` ${className}` : ''}`}>
      <label htmlFor={id}>{label}</label>
      <span className="form-field__input">
        <input
          id={id}
          ref={inputRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          {...(amount ? amountInputHandlers(onChange, { signed }) : time ? timeInputHandlers(onChange) : {})}
          inputMode={amount && !signed ? 'decimal' : inputMode}
          maxLength={maxLength}
          autoComplete="off"
          disabled={disabled}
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
