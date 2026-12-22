// An amount in Serbian words, as on the old invoices' "Slovima:" line:
// 104.75 → "stočetiridinara 75/100 para" (the words written together).

const ONES = ['', 'jedan', 'dva', 'tri', 'četiri', 'pet', 'šest', 'sedam', 'osam', 'devet']
const TEENS = [
  'deset',
  'jedanaest',
  'dvanaest',
  'trinaest',
  'četrnaest',
  'petnaest',
  'šesnaest',
  'sedamnaest',
  'osamnaest',
  'devetnaest',
]
const TENS = ['', '', 'dvadeset', 'trideset', 'četrdeset', 'pedeset', 'šezdeset', 'sedamdeset', 'osamdeset', 'devedeset']
const HUNDREDS = ['', 'sto', 'dvesta', 'trista', 'četiristo', 'petsto', 'šesto', 'sedamsto', 'osamsto', 'devetsto']

/** 0–999; `feminine` for thousands ("jedna", "dve"). */
function belowThousand(n: number, feminine = false): string {
  const h = Math.floor(n / 100)
  const rest = n % 100
  let words = HUNDREDS[h]
  if (rest >= 10 && rest < 20) return words + TEENS[rest - 10]
  words += TENS[Math.floor(rest / 10)]
  const one = rest % 10
  if (feminine && one === 1) return words + 'jedna'
  if (feminine && one === 2) return words + 'dve'
  return words + ONES[one]
}

/** The grammatical form after a number: 1 → one, 2–4 → few, else many (11–14 are many). */
function form(n: number, one: string, few: string, many: string): string {
  const lastTwo = n % 100
  if (lastTwo >= 11 && lastTwo <= 14) return many
  const last = n % 10
  if (last === 1) return one
  if (last >= 2 && last <= 4) return few
  return many
}

/** Whole dinars in words; 0 → "nula". */
export function integerInWords(n: number): string {
  if (n === 0) return 'nula'
  const millions = Math.floor(n / 1_000_000)
  const thousands = Math.floor((n % 1_000_000) / 1000)
  const rest = n % 1000
  let words = ''
  if (millions > 0) words += (millions === 1 ? '' : belowThousand(millions)) + form(millions, 'milion', 'miliona', 'miliona')
  if (thousands > 0) words += (thousands === 1 ? '' : belowThousand(thousands, true)) + form(thousands, 'hiljadu', 'hiljade', 'hiljada')
  return words + belowThousand(rest)
}

/** "stočetiridinara 75/100 para" for 104.75. */
export function amountInWords(amount: number): string {
  const cents = Math.round(Math.abs(amount) * 100)
  const dinars = Math.floor(cents / 100)
  const para = String(cents % 100).padStart(2, '0')
  return `${integerInWords(dinars)}${form(dinars, 'dinar', 'dinara', 'dinara')} ${para}/100 para`
}
