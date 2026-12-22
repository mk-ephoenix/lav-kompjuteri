// Numbers as the old app shows them: two decimals, comma thousands separator
// ("1,200.00"), whatever the Windows language setting is.
const twoDecimals = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function formatDecimal(value: number): string {
  return twoDecimals.format(value)
}

/**
 * Reads a non-negative number typed by the user. Accepts both the app's own
 * format and the Serbian one:
 *   "1200", "1200.5", "1200,5"   -> 1200.5 / 1200.5
 *   "1,200.50", "1.200,50"       -> 1200.5 (the last separator is the decimal one)
 *   "1,200"                      -> 1200   (comma + groups of 3 digits, as the grid shows it)
 *   "1.200.000"                  -> 1200000
 * Returns null for anything else, including negative numbers.
 */
export function parseDecimal(text: string): number | null {
  let t = text.replace(/\s/g, '')
  if (t === '') return null
  const dot = t.lastIndexOf('.')
  const comma = t.lastIndexOf(',')
  if (dot >= 0 && comma >= 0) {
    // Both used: the one that comes last separates the decimals.
    const [group, decimal] = dot > comma ? [',', '.'] : ['.', ',']
    t = t.split(group).join('').replace(decimal, '.')
  } else if (/^[1-9]\d{0,2}(,\d{3})+$/.test(t)) {
    t = t.replace(/,/g, '') // "1,200": thousands, as formatDecimal writes them
  } else if (/^[1-9]\d{0,2}(\.\d{3}){2,}$/.test(t)) {
    t = t.replace(/\./g, '') // "1.200.000"
  } else {
    t = t.replace(',', '.') // "1200,5"
  }
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  return Number(t)
}

/**
 * A money field's text after the user leaves it: two decimals, no thousands
 * separator ("22" -> "22.00", "1200,5" -> "1200.50", "" -> "0.00").
 * Text that isn't a valid amount is left as typed, so Snimi can report it.
 */
export function formatAmountInput(text: string): string {
  if (text.trim() === '') return '0.00'
  const value = parseDecimal(text)
  return value === null ? text : value.toFixed(2)
}

/**
 * Like parseDecimal, but a leading minus is allowed, for values that can be
 * negative such as temperatures: "-18" -> -18, "-18,5" -> -18.5, "4" -> 4.
 */
export function parseSignedDecimal(text: string): number | null {
  const t = text.replace(/\s/g, '')
  const negative = t.startsWith('-')
  const value = parseDecimal(negative ? t.slice(1) : t)
  if (value === null) return null
  return negative ? -value : value
}

/**
 * formatAmountInput for values that can be negative ("-18" -> "-18.00",
 * "" -> "0.00"); text that isn't a number is left as typed.
 */
export function formatSignedAmountInput(text: string): string {
  if (text.trim() === '') return '0.00'
  const value = parseSignedDecimal(text)
  // `|| 0` turns -0 into 0, so "-0" becomes "0.00".
  return value === null ? text : (value || 0).toFixed(2)
}
