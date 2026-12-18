// UI preview (docs/screens/COMMON.md, "UI Previews"): invented sample rows for
// the Izveštaji screen, so its grids and pivots can be looked at before the
// report bindings exist. No real people; replaced by bindings when the screen
// is implemented.

export interface SamplePurchasePoint {
  id: number
  name: string
}

export interface SampleSupplier {
  code: string
  name: string
  city: string
  address: string
  /** PIB; empty for a farmer (Poljoprivrednici), set for a company (Firme). */
  taxId: string
}

export interface SampleFruit {
  id: number
  name: string
}

/** One receipt note item, as the reports would read it. */
export interface SampleDelivery {
  id: number
  supplierCode: string
  fruitId: number
  purchasePointId: number
  /** "YYYY-MM-DD" */
  date: string
  gross: number
  net: number
  price: number
  /** The receipt note's number; items of one supplier, day and point share a note. */
  noteNumber: string
  /** Packaging (Tip gajbe). */
  packaging: string
  /** Crates issued to the supplier (Gajbi -) and received back with the fruit (Gajbi +). */
  issued: number
  received: number
}

export const VAT_RATE = 10

export const PURCHASE_POINTS: SamplePurchasePoint[] = [
  { id: 1, name: 'Caric' },
  { id: 2, name: 'Subotica' },
  { id: 3, name: 'Divci' },
]

export const SUPPLIERS: SampleSupplier[] = [
  { code: '57', name: 'PETROVIĆ MILAN', city: 'Tupanci', address: 'Glavna 12', taxId: '' },
  { code: '104', name: 'JOVANOVIĆ RADA', city: 'Brezovica', address: 'Polje bb', taxId: '' },
  { code: '233', name: 'ĐORĐEVIĆ STEVAN', city: 'Divci', address: 'Lipa 4', taxId: '' },
  { code: '318', name: 'ČOLIĆ MIRJANA', city: 'Kotešica', address: 'Vrh 7', taxId: '' },
  { code: '402', name: 'AGRO DOLINA DOO', city: 'Valjevo', address: 'Industrijska 3', taxId: '108765432' },
  { code: '517', name: 'NIKOLIĆ BRANKO', city: 'Lelić', address: 'Školska 9', taxId: '' },
  { code: '598', name: 'ZZ ZLATNA BOBICA', city: 'Subotica', address: 'Zadružna 1', taxId: '104455667' },
  { code: '730', name: 'ŠARIĆ VESNA', city: 'Tupanci', address: 'Potok 21', taxId: '' },
  { code: '845', name: 'ILIĆ DRAGOLJUB', city: 'Divci', address: 'Breg 2', taxId: '' },
  { code: '1201', name: 'VOĆE PLUS DOO', city: 'Šabac', address: 'Mačvanska 40', taxId: '109988776' },
  { code: '1517', name: 'ŽIVKOVIĆ GORAN', city: 'Brezovica', address: 'Kraj 5', taxId: '' },
  { code: '2204', name: 'ANTIĆ LJILJANA', city: 'Kotešica', address: 'Centar 11', taxId: '' },
  { code: '30007', name: 'ZZ VOĆNA ZORA', city: 'Subotica', address: 'Pijačna 6', taxId: '106677889' },
]

export const FRUITS: SampleFruit[] = [
  { id: 1, name: 'Malina organska' },
  { id: 2, name: 'Sveža jagoda bez peteljke' },
  { id: 3, name: 'Sveža jagoda sa peteljkom' },
  { id: 4, name: 'Sveža kupina' },
  { id: 5, name: 'Sveža malina Vilamet' },
  { id: 6, name: 'Sveža malina Miker' },
  { id: 7, name: 'Sveža višnja II klasa' },
  { id: 8, name: 'Višnja I klasa' },
  // Longer names: the pivot widens the first one's column, the second gets a third header line.
  { id: 9, name: 'Smrznuta malina Vilamet rolend' },
  { id: 10, name: 'Smrznuta kupina bez peteljke prve klase' },
]

// [supplier code, fruit id, purchase point id, date, gross, net, price]
type Row = [string, number, number, string, number, number, number]

const ROWS: Row[] = [
  ['57', 5, 1, '2026-06-12', 54.5, 45.5, 324.07],
  ['57', 9, 1, '2026-06-20', 31, 28.5, 410],
  ['233', 10, 1, '2026-07-02', 22.5, 20, 385.5],
  ['57', 5, 1, '2026-06-14', 42.5, 35, 342.59],
  ['57', 1, 1, '2026-06-20', 120, 101.4, 370.37],
  ['104', 5, 1, '2026-06-13', 29.5, 24.5, 324.07],
  ['104', 6, 1, '2026-06-15', 63, 54.5, 296.3],
  ['104', 5, 3, '2026-06-18', 212.3, 177.8, 342.59],
  ['233', 7, 3, '2026-06-02', 330, 301.2, 32.41],
  ['233', 8, 3, '2026-06-05', 1310.5, 1227.4, 50.93],
  ['233', 5, 3, '2026-06-22', 91.5, 80, 277.78],
  ['318', 2, 2, '2026-05-11', 158.5, 142, 106.48],
  ['318', 3, 2, '2026-05-12', 96, 85, 87.96],
  ['402', 2, 2, '2026-05-10', 13520, 12427.8, 106.48],
  ['402', 3, 2, '2026-05-14', 5102.6, 4697.3, 87.96],
  ['402', 4, 2, '2026-07-03', 85, 78, 120.37],
  ['402', 7, 1, '2026-06-08', 650.2, 584.2, 27.78],
  ['517', 5, 1, '2026-06-16', 170.5, 139.5, 324.07],
  ['517', 5, 1, '2026-06-19', 805.5, 668, 351.85],
  ['517', 6, 1, '2026-06-21', 122, 104.5, 296.3],
  ['598', 1, 2, '2026-06-25', 3655.4, 3074.99, 277.78],
  ['598', 5, 2, '2026-06-26', 3950, 3297.9, 324.07],
  ['598', 4, 2, '2026-07-04', 540, 487, 120.37],
  ['730', 2, 1, '2026-05-18', 160.5, 154.5, 106.48],
  ['730', 3, 1, '2026-05-19', 205, 191.5, 87.96],
  ['730', 5, 1, '2026-06-17', 255.5, 211, 342.59],
  ['845', 8, 3, '2026-06-06', 571, 526.7, 50.93],
  ['845', 7, 3, '2026-06-07', 640, 584.2, 32.41],
  ['845', 4, 3, '2026-07-01', 48, 39.5, 111.11],
  ['1201', 2, 2, '2026-05-09', 2520.4, 2352.5, 106.48],
  ['1201', 1, 1, '2026-06-24', 864, 727.1, 296.3],
  ['1201', 5, 1, '2026-06-24', 345, 285.4, 324.07],
  ['1517', 5, 1, '2026-06-13', 11, 9, 277.78],
  ['1517', 5, 1, '2026-06-15', 136, 113, 324.07],
  ['1517', 5, 3, '2026-06-18', 75, 62.5, 342.59],
  ['2204', 5, 1, '2026-06-14', 0, 0, 0],
  ['2204', 8, 2, '2026-06-03', 1320, 1227.4, 50.93],
  ['2204', 6, 2, '2026-06-23', 30, 27.5, 296.3],
  ['30007', 7, 2, '2026-06-01', 9410.6, 8924.8, 27.78],
  ['30007', 8, 2, '2026-06-04', 2100, 1965.3, 50.93],
  ['30007', 4, 2, '2026-07-02', 140, 117.5, 111.11],
]

/** The three sample crates, numbered as on the Robni izveštaj packaging table. */
export const PACKAGING = ['Gajba 6/1', 'Gajba 4/1', 'Gajbe 3/1-za organsku'] as const

// Organic raspberries in the organic crate, strawberries and frozen fruit in
// 4/1, the rest in 6/1 (kg per crate for the crate count).
function packagingOf(fruitId: number): { name: string; kg: number } {
  if (fruitId === 1) return { name: PACKAGING[2], kg: 3 }
  if (fruitId === 2 || fruitId === 3 || fruitId >= 9) return { name: PACKAGING[1], kg: 4 }
  return { name: PACKAGING[0], kg: 6 }
}

// Note numbers: one note per supplier, day and point, numbered by date from 9501.
const noteKey = ([code, , point, date]: Row) => `${date}|${code}|${point}`
const NOTE_NUMBERS = new Map(
  [...new Set(ROWS.map(noteKey))].sort().map((key, i) => [key, String(9501 + i)] as const),
)

export const DELIVERIES: SampleDelivery[] = ROWS.map((row, i) => {
  const [supplierCode, fruitId, purchasePointId, date, gross, net, price] = row
  const pack = packagingOf(fruitId)
  const received = Math.round(gross / pack.kg)
  // Varied: some suppliers got no crates, some as many as they brought back, some half.
  const issued = i % 3 === 0 ? 0 : i % 3 === 1 ? received : Math.round(received / 2)
  return {
    id: i + 1,
    supplierCode,
    fruitId,
    purchasePointId,
    date,
    gross,
    net,
    price,
    noteNumber: NOTE_NUMBERS.get(noteKey(row)) ?? '',
    packaging: pack.name,
    issued,
    received,
  }
})

export const findSupplier = (code: string) => SUPPLIERS.find((s) => s.code === code.trim()) ?? null
export const fruitName = (id: number) => FRUITS.find((f) => f.id === id)?.name ?? ''

const round2 = (n: number) => Math.round(n * 100) / 100

/** As on the receipt notes: base = round(net × price, 2), vat = round(base × rate / 100, 2). */
export function amounts(d: SampleDelivery) {
  const base = round2(d.net * d.price)
  const vat = round2((base * VAT_RATE) / 100)
  return { base, vat, total: round2(base + vat) }
}

/** A payout to a supplier (Isplate): Žiralno, Robno, Gotovina, Razlika u ceni. */
export interface SamplePayout {
  supplierCode: string
  kind: 'transfer' | 'goods' | 'cash' | 'price_difference'
  amount: number
  /** "YYYY-MM-DD" */
  date: string
  receiptNumber: string
  bankAccount: string
  note: string
}

type PayoutRow = Pick<SamplePayout, 'supplierCode' | 'kind' | 'amount'>

// Some suppliers have several payouts of one type, some only one type, some
// none (left out of "Ukupno isplaćeno dinara"); one has every type.
const PAYOUT_ROWS: PayoutRow[] = [
  { supplierCode: '57', kind: 'transfer', amount: 25000 },
  { supplierCode: '57', kind: 'transfer', amount: 12450.5 },
  { supplierCode: '104', kind: 'cash', amount: 8000 },
  { supplierCode: '104', kind: 'goods', amount: 2722 },
  { supplierCode: '233', kind: 'transfer', amount: 60000 },
  { supplierCode: '233', kind: 'price_difference', amount: 1250.4 },
  { supplierCode: '402', kind: 'transfer', amount: 1500000 },
  { supplierCode: '402', kind: 'goods', amount: 48600 },
  { supplierCode: '402', kind: 'cash', amount: 15000 },
  { supplierCode: '402', kind: 'price_difference', amount: 3320.75 },
  { supplierCode: '517', kind: 'cash', amount: 666 },
  { supplierCode: '598', kind: 'transfer', amount: 1200000 },
  { supplierCode: '845', kind: 'goods', amount: 5400 },
  { supplierCode: '1201', kind: 'transfer', amount: 300000 },
  { supplierCode: '1201', kind: 'transfer', amount: 150000 },
  { supplierCode: '2204', kind: 'price_difference', amount: 980 },
  { supplierCode: '30007', kind: 'transfer', amount: 250000 },
  { supplierCode: '30007', kind: 'cash', amount: 22724 },
]

// Dates spread over June – August 2026; transfers go to an (invented) account,
// a few payouts have a note.
export const PAYOUTS: SamplePayout[] = PAYOUT_ROWS.map((p, i) => ({
  ...p,
  date: `2026-${String(6 + (i % 3)).padStart(2, '0')}-${String(3 + ((i * 7) % 25)).padStart(2, '0')}`,
  receiptNumber: String(301 + i),
  bankAccount: p.kind === 'transfer' ? `160-00${String(4100 + i * 37).padStart(6, '0')}-${String(10 + i)}` : '',
  note: i % 5 === 0 ? 'Akontacija' : i % 7 === 3 ? 'Konačni obračun' : '',
}))
