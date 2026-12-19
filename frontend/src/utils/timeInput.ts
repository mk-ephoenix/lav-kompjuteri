import type { FocusEvent, KeyboardEvent } from 'react'

// Time of day typed as "hh:mm" (e.g. "Vreme ukljucenja" on Zamrzavanje).

const VALID = /^([01]\d|2[0-3]):[0-5]\d$/

/** "" (no time) or a whole "hh:mm" (00:00–23:59). */
export function isValidTime(text: string): boolean {
  return text === '' || VALID.test(text)
}

/**
 * A time field's text after the user leaves it: "8" -> "08:00", "830" -> "08:30",
 * "8.30" / "8,30" / "8:3" -> "08:30", "" stays "". Anything that isn't a time of day
 * is left as typed, so Snimi can report it.
 */
export function completeTime(text: string): string {
  const t = text.trim()
  if (t === '') return ''
  let hours: string
  let minutes: string
  let m: RegExpExecArray | null
  if ((m = /^(\d{1,2})$/.exec(t))) {
    hours = m[1]
    minutes = '00'
  } else if ((m = /^(\d{1,2})(\d{2})$/.exec(t))) {
    hours = m[1]
    minutes = m[2]
  } else if ((m = /^(\d{1,2})[.,:](\d{1,2})$/.exec(t))) {
    hours = m[1]
    // "8:3" is half past eight, as "8.3" would be.
    minutes = m[2].padEnd(2, '0')
  } else {
    return text
  }
  const result = `${hours.padStart(2, '0')}:${minutes}`
  return VALID.test(result) ? result : text
}

/** Handlers for a time input: leaving it or pressing Enter completes the time. */
export function timeInputHandlers(onChange: (value: string) => void) {
  return {
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') onChange(completeTime(e.currentTarget.value))
    },
    onBlur: (e: FocusEvent<HTMLInputElement>) => onChange(completeTime(e.currentTarget.value)),
  }
}
