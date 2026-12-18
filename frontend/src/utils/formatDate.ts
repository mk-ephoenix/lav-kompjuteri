const DAYS = [
  'nedelja',
  'ponedeljak',
  'utorak',
  'sreda',
  'četvrtak',
  'petak',
  'subota',
]

const MONTHS = [
  'Januar',
  'Februar',
  'Mart',
  'April',
  'Maj',
  'Jun',
  'Jul',
  'Avgust',
  'Septembar',
  'Oktobar',
  'Novembar',
  'Decembar',
]

/** Formats a date as on the home screen, e.g. "utorak 15 Decembar 2026". */
export function formatLongDate(date: Date): string {
  return `${DAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

/** Local calendar date as "YYYY-MM-DD", for the `dateTime` attribute of <time>. */
export function toIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Short date as on printed documents, e.g. "15.12.2026". */
export function formatShortDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/** Parses a stored date "YYYY-MM-DD" as a local calendar date; null if it isn't one. */
export function parseIsoDate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return null
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return date.getMonth() === Number(m[2]) - 1 ? date : null
}

/** A stored date as the grids show it, without leading zeros: "2021-06-14" → "14.6.2021". */
export function formatGridDate(iso: string): string {
  const date = parseIsoDate(iso)
  return date ? `${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()}` : iso
}

/** A stored date as printed documents show it: "2021-06-14" → "14.06.2021". */
export function formatPrintDate(iso: string): string {
  const date = parseIsoDate(iso)
  return date ? formatShortDate(date) : iso
}

/** Print time in a label footer, e.g. "Četvrtak, 17 Decembar 2026 u 17:58:08". */
export function formatPrintTimestamp(date: Date): string {
  const day = DAYS[date.getDay()]
  const time = `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`
  return `${day[0].toUpperCase()}${day.slice(1)}, ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()} u ${time}`
}
