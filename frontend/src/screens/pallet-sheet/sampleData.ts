// UI preview (docs/screens/COMMON.md, "UI Previews"): invented sample rows for
// the Paletni list (Presipanje) screen, so it can be looked at before it has
// bindings. Pallet numbers (SJ1, MA3…) are the invented ones of Formiranje paleta.

/** The Kvalitet options, in the old app's order (two columns: 4 + 3). */
export const QUALITIES = ['Rolend', 'Bruh', 'Griz', 'Blok', 'Kupina konfitura', 'Kupina pire', 'Kupina blok'] as const

export type Quality = (typeof QUALITIES)[number]

export interface SampleFruit {
  id: number
  name: string
}

export interface SamplePackaging {
  id: number
  name: string
  /** kg per piece, for the printed `NETO:` */
  weight: number
}

/** Fruits for `Naziv robe` (Voće). */
export const SAMPLE_FRUITS: SampleFruit[] = [
  { id: 1, name: 'Brkati' },
  { id: 2, name: 'Sveža jagoda bez peteljke' },
  { id: 3, name: 'Malina' },
  { id: 4, name: 'Kupina' },
  { id: 5, name: 'Višnja' },
]

/** Packaging for `Kutije` and `Kese` (Ambalaža). */
export const SAMPLE_PACKAGING: SamplePackaging[] = [
  { id: 3, name: 'Kartonska kutija', weight: 0.5 },
  { id: 7, name: 'Kartonska kutija 10 kg', weight: 0.45 },
  { id: 9, name: 'PVC kesa 10 kg', weight: 0.025 },
  { id: 12, name: 'PVC kesa 2,5 kg', weight: 0.012 },
]

/** One pallet sheet made by pouring frozen pallets over (presipanje). */
export interface PalletSheet {
  number: string
  /** YYYY-MM-DD */
  date: string
  /** Free text: the frozen pallets poured into this one, e.g. "SJ1, SJ4". */
  sourcePallets: string
  fruitId: number
  fruitName: string
  quality: Quality
  palletWeight: number
  gross: number
  packagingWeight: number
  boxId: number
  boxName: string
  bagId: number
  bagName: string
  newBoxes: number
  usedBoxes: number
  newBags: number
  usedBags: number
}

export const SAMPLE_SHEETS: PalletSheet[] = [
  {
    number: 'PR1',
    date: '2026-07-03',
    sourcePallets: 'SJ1, SJ4',
    fruitId: 2,
    fruitName: 'Sveža jagoda bez peteljke',
    quality: 'Blok',
    palletWeight: 22.5,
    gross: 812.4,
    packagingWeight: 18.6,
    boxId: 7,
    boxName: 'Kartonska kutija 10 kg',
    bagId: 9,
    bagName: 'PVC kesa 10 kg',
    newBoxes: 76,
    usedBoxes: 0,
    newBags: 76,
    usedBags: 0,
  },
  {
    number: 'PR2',
    date: '2026-07-03',
    sourcePallets: 'SJ12',
    fruitId: 2,
    fruitName: 'Sveža jagoda bez peteljke',
    quality: 'Griz',
    palletWeight: 20,
    gross: 405.25,
    packagingWeight: 9.1,
    boxId: 7,
    boxName: 'Kartonska kutija 10 kg',
    bagId: 9,
    bagName: 'PVC kesa 10 kg',
    newBoxes: 30,
    usedBoxes: 8,
    newBags: 38,
    usedBags: 0,
  },
  {
    number: 'PR3',
    date: '2026-07-20',
    sourcePallets: 'MA3, KU7',
    fruitId: 3,
    fruitName: 'Malina',
    quality: 'Rolend',
    palletWeight: 25,
    gross: 1046.8,
    packagingWeight: 24,
    boxId: 3,
    boxName: 'Kartonska kutija',
    bagId: 12,
    bagName: 'PVC kesa 2,5 kg',
    newBoxes: 100,
    usedBoxes: 0,
    newBags: 380,
    usedBags: 20,
  },
  {
    number: 'PR4',
    date: '2026-08-02',
    sourcePallets: 'KU2, KU3, KU5',
    fruitId: 4,
    fruitName: 'Kupina',
    quality: 'Kupina pire',
    palletWeight: 0,
    gross: 618,
    packagingWeight: 12.75,
    boxId: 3,
    boxName: 'Kartonska kutija',
    bagId: 9,
    bagName: 'PVC kesa 10 kg',
    newBoxes: 0,
    usedBoxes: 60,
    newBags: 60,
    usedBags: 0,
  },
  {
    number: 'PR5',
    date: '2026-08-14',
    sourcePallets: 'KU9',
    fruitId: 4,
    fruitName: 'Kupina',
    quality: 'Kupina konfitura',
    palletWeight: 22.5,
    gross: 287.3,
    packagingWeight: 6.2,
    boxId: 7,
    boxName: 'Kartonska kutija 10 kg',
    bagId: 12,
    bagName: 'PVC kesa 2,5 kg',
    newBoxes: 26,
    usedBoxes: 0,
    newBags: 104,
    usedBags: 0,
  },
  {
    number: 'PR6',
    date: '2026-09-01',
    sourcePallets: 'B_2',
    fruitId: 1,
    fruitName: 'Brkati',
    quality: 'Bruh',
    palletWeight: 100,
    gross: 1520.5,
    packagingWeight: 31.4,
    boxId: 3,
    boxName: 'Kartonska kutija',
    bagId: 9,
    bagName: 'PVC kesa 10 kg',
    newBoxes: 140,
    usedBoxes: 0,
    newBags: 140,
    usedBags: 0,
  },
]
