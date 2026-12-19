// UI preview (feature/ui-previews): invented invoices (Računi-Otpremnice),
// their items and articles. Replaced by Go bindings when the screen is
// implemented. Buyers are invented companies; no real people.

export interface InvoiceArticle {
  code: string
  name: string
  unit: string
  price: number
}

export interface InvoiceItem {
  id: number
  /** "Rb." / "Red. Broj" */
  lineNo: number
  /** Article code; "" for a text item ("Tekstualna stavka"). */
  articleCode: string
  /** "Naziv artikla": the article's name or the text item's "Tekst za stampu". */
  articleName: string
  unit: string
  quantity: number
  /** "Polj.por. %": the farmer's tax rate. */
  farmerTaxRate: number
  /** "Cena": price without VAT. */
  price: number
  discount: number
  /** "Porez%" */
  vatRate: number
}

export interface Invoice {
  id: number
  number: number
  customerName: string
  customerAddress: string
  taxId: string
  /** "Datum računa", YYYY-MM-DD */
  date: string
  /** "DPO": date of turnover, YYYY-MM-DD */
  turnoverDate: string
  /** "Valuta": payment due date, YYYY-MM-DD */
  dueDate: string
  idCardNumber: string
  unloadingPlace: string
  trailer: string
  loadingTemperature: string
  loadingPlace: string
  driver: string
  vehicle: string
  accompanyingDocs: string
  note: string
  items: InvoiceItem[]
}

export const SAMPLE_ARTICLES: InvoiceArticle[] = [
  { code: '1', name: 'Malina rolend', unit: 'kg', price: 410 },
  { code: '2', name: 'Malina griz', unit: 'kg', price: 320 },
  { code: '3', name: 'Kupina', unit: 'kg', price: 260 },
  { code: '4', name: 'Višnja', unit: 'kg', price: 95.5 },
  { code: '5', name: 'Šljiva', unit: 'kg', price: 48 },
  { code: '12', name: 'Gajba 6/1', unit: 'kom', price: 120 },
]

const item = (
  id: number,
  lineNo: number,
  articleCode: string,
  articleName: string,
  quantity: number,
  price: number,
  vatRate: number,
  farmerTaxRate = 0,
  unit = 'kg',
  discount = 0,
): InvoiceItem => ({ id, lineNo, articleCode, articleName, unit, quantity, farmerTaxRate, price, discount, vatRate })

const INVOICES: Invoice[] = [
  {
    id: 41,
    number: 1041,
    customerName: 'Voćni kutak d.o.o.',
    customerAddress: 'Industrijska 4, Novi Grad',
    taxId: '100000017',
    date: '2026-12-15',
    turnoverDate: '2026-12-15',
    dueDate: '2027-01-14',
    idCardNumber: '',
    unloadingPlace: 'Novi Grad',
    trailer: 'PR-112',
    loadingTemperature: '-18',
    loadingPlace: 'Loznica',
    driver: 'Vozač A.',
    vehicle: 'LO 123-AB',
    accompanyingDocs: 'CMR 55/26',
    note: 'Palete 12, 13, 14',
    items: [
      item(1, 1, '1', 'Malina rolend', 4200, 410, 10, 8),
      item(2, 2, '3', 'Kupina', 1150.5, 260, 10, 8),
      item(3, 3, '', 'Prevoz do kupca', 1, 18000, 20, 0, 'kom'),
    ],
  },
  {
    id: 42,
    number: 1042,
    customerName: 'Hladnjača Sever a.d.',
    customerAddress: 'Lučka 18, Rečni Pristan',
    taxId: '100000025',
    date: '2026-12-16',
    turnoverDate: '2026-12-16',
    dueDate: '2027-02-14',
    idCardNumber: '',
    unloadingPlace: 'Rečni Pristan',
    trailer: '',
    loadingTemperature: '-20',
    loadingPlace: 'Loznica',
    driver: 'Vozač B.',
    vehicle: 'LO 456-CD',
    accompanyingDocs: '',
    note: '',
    items: [item(4, 1, '2', 'Malina griz', 9800, 320, 10, 8, 'kg', 2)],
  },
  {
    id: 43,
    number: 1043,
    customerName: 'Pekara Zlatno Zrno',
    customerAddress: 'Glavna 7, Bresnica',
    taxId: '',
    date: '2026-12-17',
    turnoverDate: '2026-12-17',
    dueDate: '2026-12-17',
    idCardNumber: '009912345',
    unloadingPlace: 'Bresnica',
    trailer: '',
    loadingTemperature: '',
    loadingPlace: 'Loznica',
    driver: '',
    vehicle: '',
    accompanyingDocs: '',
    note: 'Gotovinsko plaćanje',
    items: [
      item(5, 1, '4', 'Višnja', 85, 95.5, 10),
      item(6, 2, '5', 'Šljiva', 240, 48, 10),
      item(7, 3, '12', 'Gajba 6/1', 30, 120, 20, 0, 'kom'),
    ],
  },
  {
    id: 44,
    number: 1044,
    customerName: 'Export Bobice d.o.o.',
    customerAddress: 'Zapadni put 200, Malinovo',
    taxId: '100000033',
    date: '2026-12-18',
    turnoverDate: '2026-12-18',
    dueDate: '2027-03-18',
    idCardNumber: '',
    unloadingPlace: 'Malinovo',
    trailer: 'PR-907',
    loadingTemperature: '-18',
    loadingPlace: 'Loznica',
    driver: 'Vozač C.',
    vehicle: 'LO 789-EF',
    accompanyingDocs: 'CMR 61/26, fitosertifikat',
    note: 'Palete 31–40',
    items: [],
  },
]

/** Newest first, as the list shows them. */
export const SAMPLE_INVOICES: Invoice[] = [...INVOICES].reverse()

const round2 = (n: number) => Math.round(n * 100) / 100

/** An item's amount without VAT, after the discount. */
export const itemBase = (it: InvoiceItem) => round2(it.quantity * it.price * (1 - it.discount / 100))
/** "PDV": the item's VAT. */
export const itemVat = (it: InvoiceItem) => round2((itemBase(it) * it.vatRate) / 100)
/** "Prodajna cena": price with VAT. */
export const itemSalePrice = (it: InvoiceItem) => round2(it.price * (1 + it.vatRate / 100))
/** "Vrednost" / "Iznos": the invoice total with VAT. */
export const invoiceValue = (inv: Invoice) => round2(inv.items.reduce((sum, it) => sum + itemBase(it) + itemVat(it), 0))
