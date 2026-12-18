import { useLayoutEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import { parseIsoDate, toIsoDate } from '../utils/formatDate'
import './DateField.css'

// A date field in three parts, dd.mm.gggg, that behaves like the browser's
// date input (click a part to select it, digits overwrite it and jump to the
// next part, arrows move and change parts), with a 📅 button for the calendar.
//
// WebView2's own <input type="date"> loses typed digits: typing 17122026
// stopped at the month and the year's first digit replaced the month. So the
// typing is handled here on a plain input; the browser's date input is only
// used for its calendar, opened from the 📅 button.

interface DateFieldProps {
  id?: string
  /** "YYYY-MM-DD", or "" while the parts don't make a whole valid date. */
  value: string
  onChange: (iso: string) => void
  /** A day picked in the calendar (after onChange). */
  onPick?: (iso: string) => void
  /**
   * Told after every edit whether the field holds a date that is typed but
   * not valid (some part filled, e.g. "17.12.20" or "31.02.2026"); the value
   * is "" then. An optional date field uses it to tell "empty" from "wrong".
   * To show a new value over such text, remount the field (React `key`).
   */
  onValidityChange?: (invalid: boolean) => void
  'aria-label'?: string
  disabled?: boolean
  className?: string
}

type Part = 0 | 1 | 2 // day, month, year
type Parts = [string, string, string] // digits typed, '' = empty

/** Where each part sits in "dd.mm.gggg". */
const RANGES: readonly [number, number][] = [
  [0, 2],
  [3, 5],
  [6, 10],
]
const PLACEHOLDERS = ['dd', 'mm', 'gggg'] as const
const WIDTHS = [2, 2, 4] as const

const show = (parts: Parts) =>
  parts.map((p, i) => (p === '' ? PLACEHOLDERS[i] : p.padStart(WIDTHS[i], '0'))).join('.')

function partsOf(iso: string): Parts {
  const date = parseIsoDate(iso)
  if (!date) return ['', '', '']
  return [String(date.getDate()), String(date.getMonth() + 1), String(date.getFullYear())]
}

/** The parts as "YYYY-MM-DD", or "" if they aren't a whole valid date. */
function isoOf([d, m, y]: Parts): string {
  if (d === '' || m === '' || y.length !== 4 || Number(y) < 1000) return ''
  const date = new Date(Number(y), Number(m) - 1, Number(d))
  if (date.getDate() !== Number(d) || date.getMonth() !== Number(m) - 1) return ''
  return toIsoDate(date)
}

const partAt = (caret: number): Part => (caret <= 2 ? 0 : caret <= 5 ? 1 : 2)

export function DateField({ id, value, onChange, onPick, onValidityChange, disabled, className, ...rest }: DateFieldProps) {
  const [parts, setParts] = useState<Parts>(() => partsOf(value))
  const [active, setActive] = useState<Part>(0)
  // A new value from outside (Novi, a row loaded into the form) replaces the
  // parts; the value this field reported itself doesn't.
  const [shownValue, setShownValue] = useState(value)
  if (value !== shownValue) {
    setShownValue(value)
    if (value !== isoOf(parts)) setParts(partsOf(value))
  }
  const inputRef = useRef<HTMLInputElement>(null)
  const pickerRef = useRef<HTMLInputElement>(null)
  // Digits typed into the active part since it was entered; the next digit
  // adds to them, a new part starts empty.
  const typed = useRef('')

  // Keep the active part selected, as the browser's date input does.
  const text = show(parts)
  useLayoutEffect(() => {
    const input = inputRef.current
    if (input && document.activeElement === input) input.setSelectionRange(...RANGES[active])
  }, [text, active])

  const update = (next: Parts) => {
    setParts(next)
    const iso = isoOf(next)
    setShownValue(iso)
    onChange(iso)
    onValidityChange?.(iso === '' && next.some((p) => p !== ''))
  }

  const enter = (part: Part) => {
    typed.current = ''
    setActive(part)
    const input = inputRef.current
    if (input) input.setSelectionRange(...RANGES[part])
  }

  const typeDigit = (digit: string) => {
    const buffer = typed.current + digit
    const next: Parts = [...parts]
    next[active] = buffer
    update(next)
    // Day and month take two digits, or one that can't start a longer number
    // (4–9 for the day, 2–9 for the month); the year takes four.
    const full =
      active === 2 ? buffer.length >= 4 : buffer.length >= 2 || Number(buffer) > (active === 0 ? 3 : 1)
    if (full && active < 2) enter((active + 1) as Part)
    else typed.current = full ? '' : buffer
  }

  const step = (by: number) => {
    const next: Parts = [...parts]
    const [min, max] = active === 0 ? [1, 31] : active === 1 ? [1, 12] : [1000, 9999]
    const current = parts[active] === '' ? (active === 2 ? new Date().getFullYear() : min) - by : Number(parts[active])
    let n = current + by
    if (n > max) n = min
    if (n < min) n = max
    next[active] = String(n)
    typed.current = ''
    update(next)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab' || e.key === 'Enter' || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    if (/^\d$/.test(e.key)) typeDigit(e.key)
    else if (e.key === 'ArrowRight' || e.key === '.' || e.key === '/' || e.key === '-' || e.key === ',')
      enter(Math.min(active + 1, 2) as Part)
    else if (e.key === 'ArrowLeft') enter(Math.max(active - 1, 0) as Part)
    else if (e.key === 'Home') enter(0)
    else if (e.key === 'End') enter(2)
    else if (e.key === 'ArrowUp') step(1)
    else if (e.key === 'ArrowDown') step(-1)
    else if (e.key === 'Backspace' || e.key === 'Delete') {
      const next: Parts = [...parts]
      if (next[active] === '' && e.key === 'Backspace' && active > 0) {
        enter((active - 1) as Part)
        return
      }
      next[active] = ''
      typed.current = ''
      update(next)
    }
  }

  // A pasted date ("17.12.2026", "17122026", "2026-12-17") fills all parts.
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const t = e.clipboardData.getData('text').trim()
    let m = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})\.?$/.exec(t)
    if (!m) m = /^(\d{2})(\d{2})(\d{4})$/.exec(t)
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t)
    if (m) update([String(Number(m[1])), String(Number(m[2])), m[3]])
    else if (iso) update([String(Number(iso[3])), String(Number(iso[2])), iso[1]])
  }

  const openPicker = () => {
    const picker = pickerRef.current
    if (!picker) return
    try {
      picker.showPicker()
    } catch {
      picker.focus()
    }
  }

  return (
    <span className={`date-field${className ? ` ${className}` : ''}`}>
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        value={text}
        disabled={disabled}
        aria-label={rest['aria-label']}
        className={parts.every((p) => p === '') ? 'date-field__input is-empty' : 'date-field__input'}
        onChange={() => {
          // Typing is handled in onKeyDown; anything else (drag and drop) is undone.
        }}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onFocus={() => enter(0)}
        onBlur={() => {
          typed.current = ''
        }}
        onMouseUp={(e) => {
          // A click selects the part under the pointer.
          enter(partAt(e.currentTarget.selectionStart ?? 0))
        }}
      />
      <button
        type="button"
        className="date-field__button"
        title="Kalendar"
        aria-label="Kalendar"
        disabled={disabled}
        onClick={openPicker}
      >
        📅
      </button>
      <input
        ref={pickerRef}
        type="date"
        className="date-field__picker"
        tabIndex={-1}
        aria-hidden="true"
        value={isoOf(parts)}
        onChange={(e) => {
          const iso = e.target.value
          if (!parseIsoDate(iso)) return
          update(partsOf(iso))
          onPick?.(iso)
        }}
      />
    </span>
  )
}
