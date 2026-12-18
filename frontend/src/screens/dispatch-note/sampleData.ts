// UI preview (docs/screens/COMMON.md, "UI Previews"): invented sample rows for
// the Otpremnica (Lista utovara) screen, so it can be looked at before it has
// bindings. Customers, drivers and plates are made up.

/** An article (Voće) for the Šifra lookup. */
export interface SampleArticle {
  id: number
  name: string
}

export const SAMPLE_ARTICLES: SampleArticle[] = [
  { id: 1, name: 'Brkati' },
  { id: 2, name: 'Sveža jagoda bez peteljke' },
  { id: 3, name: 'Malina' },
  { id: 4, name: 'Kupina' },
  { id: 5, name: 'Višnja' },
  { id: 11, name: 'Malina rolend' },
  { id: 12, name: 'Kupina blok' },
]

export interface DispatchItem {
  id: number
  articleId: number
  articleName: string
  gross: number
  net: number
  boxes: number
}

export interface DispatchNote {
  number: number
  /** YYYY-MM-DD */
  date: string
  customerName: string
  customerAddress: string
  taxId: string
  driverName: string
  driverIdCard: string
  vehicle: string
  trailer: string
  /** °C, may be negative. */
  loadingTemperature: number
  loadingPlace: string
  unloadingPlace: string
  note: string
  items: DispatchItem[]
}

/** Newest first, as the review grid lists them. */
export const SAMPLE_NOTES: DispatchNote[] = [
  {
    number: 104,
    date: '2026-08-20',
    customerName: 'Primer Export d.o.o.',
    customerAddress: 'Industrijska zona 12, Novi Sad',
    taxId: '101234567',
    driverName: 'Nenad Vukić',
    driverIdCard: '009876543',
    vehicle: 'SU 123-AB',
    trailer: 'SU 456-CD',
    loadingTemperature: -18,
    loadingPlace: 'Hladnjača Subotica',
    unloadingPlace: 'Novi Sad',
    note: 'Palete PR1, PR2, PR3.',
    items: [
      { id: 1041, articleId: 2, articleName: 'Sveža jagoda bez peteljke', gross: 1217.65, net: 1150.4, boxes: 114 },
      { id: 1042, articleId: 11, articleName: 'Malina rolend', gross: 1046.8, net: 997.8, boxes: 100 },
      { id: 1043, articleId: 4, articleName: 'Kupina', gross: 618, net: 580.25, boxes: 60 },
    ],
  },
  {
    number: 103,
    date: '2026-08-14',
    customerName: 'Voćar Trade',
    customerAddress: 'Glavna 3, Kanjiža',
    taxId: '108765432',
    driverName: 'Stevan Rakić',
    driverIdCard: '004561237',
    vehicle: 'KA 77-889',
    trailer: '',
    loadingTemperature: -20,
    loadingPlace: 'Hladnjača Subotica',
    unloadingPlace: 'Kanjiža',
    note: 'Paleta PR5.',
    items: [{ id: 1031, articleId: 12, articleName: 'Kupina blok', gross: 287.3, net: 258.6, boxes: 26 }],
  },
  {
    number: 102,
    date: '2026-07-20',
    customerName: 'Primer Uvoz AB',
    customerAddress: 'Hamngatan 8, Göteborg',
    taxId: '',
    driverName: 'Lars Ek',
    driverIdCard: 'S1234567',
    vehicle: 'ABC 123',
    trailer: 'XYZ 987',
    loadingTemperature: -21.5,
    loadingPlace: 'Hladnjača Subotica',
    unloadingPlace: 'Göteborg',
    note: '',
    items: [
      { id: 1021, articleId: 3, articleName: 'Malina', gross: 12980, net: 12450, boxes: 1245 },
      { id: 1022, articleId: 2, articleName: 'Sveža jagoda bez peteljke', gross: 3360.5, net: 3200.5, boxes: 320 },
      { id: 1023, articleId: 5, articleName: 'Višnja', gross: 2210, net: 2105, boxes: 210 },
      { id: 1024, articleId: 1, articleName: 'Brkati', gross: 1520.5, net: 1450, boxes: 140 },
    ],
  },
  {
    number: 99,
    date: '2026-06-17',
    customerName: 'Hladnjača Primer',
    customerAddress: 'Primerska bb, Sombor',
    taxId: '100998877',
    driverName: '',
    driverIdCard: '',
    vehicle: '',
    trailer: '',
    loadingTemperature: 0,
    loadingPlace: '',
    unloadingPlace: '',
    note: '',
    // No items yet: the items grid shows "Nema podataka.".
    items: [],
  },
]
