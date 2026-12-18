import { toIsoDate } from './formatDate'
import { parseDecimal } from './formatNumber'
import { foldForSearch } from './text'

// Reading the text cells of an imported table (components/ImportDialog.tsx):
// headers, numbers and dates as people and Excel write them.

/** A header or alias for matching: lower case, no diacritics, spaces or punctuation ("Br.prizn." → "brprizn"). */
export const foldHeader = (text: string) => foldForSearch(text).replace(/[^a-z0-9]/g, '')

/**
 * An amount: "1200", "1,200.50", "1.200,50", "1 200,50". Null if not a number ≥ 0.
 * Dots in groups of three without a comma ("150.000", "1.200.000") are thousands,
 * as in Serbian bank lists and Excel, not decimals.
 */
export function parseImportAmount(text: string): number | null {
  const t = text.trim()
  if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ''))
  return parseDecimal(t)
}

/** A supplier code as Excel may format it ("2,855", "2.855", "2 855") → "2855". */
export const normalizeImportCode = (text: string) =>
  /^[1-9]\d{0,2}([.,\s\u00a0]\d{3})+$/.test(text.trim()) ? text.replace(/[^0-9]/g, '') : text.trim()

const validDate = (year: number, month: number, day: number): string | null => {
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return toIsoDate(date)
}

const fullYear = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y))

// Excel stores dates as days since 1899-12-30; 20000–80000 is 1954–2119.
const EXCEL_EPOCH = Date.UTC(1899, 11, 30)
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * A date as "YYYY-MM-DD", or null. Accepts "18.12.2026", "18.12.2026.",
 * "2026-12-18", "18/12/2026", Excel's "12-18-26" (month first) and an Excel
 * date number (e.g. 46374). A time after the date is ignored.
 */
export function parseImportDate(text: string): string | null {
  const t = text.trim().replace(/\s+\d{1,2}:\d{2}(:\d{2})?(\s*[AaPp][Mm])?$/, '')
  let m = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?$/.exec(t)
  if (m) return validDate(Number(m[3]), Number(m[2]), Number(m[1]))
  m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t)
  if (m) return validDate(Number(m[1]), Number(m[2]), Number(m[3]))
  m = /^(\d{1,2})([/-])(\d{1,2})\2(\d{2}|\d{4})$/.exec(t)
  if (m) {
    const a = Number(m[1])
    const b = Number(m[3])
    const year = fullYear(m[4])
    // "/" is read day first (18/12/2026), Excel's "-" month first (12-18-26),
    // unless the numbers only fit the other way round.
    const dayFirst = a > 12 ? true : b > 12 ? false : m[2] === '/'
    return dayFirst ? validDate(year, b, a) : validDate(year, a, b)
  }
  if (/^\d{5}(\.\d+)?$/.test(t)) {
    const serial = Math.floor(Number(t))
    if (serial < 20000 || serial > 80000) return null
    const d = new Date(EXCEL_EPOCH + serial * DAY_MS)
    return validDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
  }
  return null
}
