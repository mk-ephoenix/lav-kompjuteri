// The text of a pallet's Code 128 barcode, shared by the Formiranje paleta and
// Presipanje printouts.

const pad2 = (n: number) => String(n).padStart(2, '0')

/** Text Code 128 can encode: diacritics dropped ("Š" -> "S", "Č"/"Ć" -> "C", "Đ" -> "DJ"). */
const withoutDiacritics = (text: string) =>
  text
    .replace(/Đ/g, 'DJ')
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')

/**
 * The pallet number (without diacritics) padded with "0" to 4 characters + a
 * date as ddmmyyyy: ("SJ4", 18.12.2026) -> "0SJ418122026".
 */
export function palletBarcodeText(number: string, date: Date | null): string {
  const day = date ? `${pad2(date.getDate())}${pad2(date.getMonth() + 1)}${date.getFullYear()}` : ''
  return `${withoutDiacritics(number).padStart(4, '0')}${day}`
}
