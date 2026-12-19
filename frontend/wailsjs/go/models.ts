export namespace backend {
	
	export interface ImportTable {
	    fileName: string;
	    rows: string[][];
	}
	export interface RestoreResult {
	    fileName: string;
	    safetyCopy: string;
	}
	export interface Status {
	    ok: boolean;
	    error?: string;
	    database?: database.Info;
	}

}

export namespace database {
	
	export interface DailyReceiptRow {
	    id: number;
	    number: string;
	    date: string;
	    base: number;
	    vatRate: number;
	    vat: number;
	    total: number;
	}
	export interface FreeReceiptNote {
	    id: number;
	    number: string;
	    date: string;
	    supplierCode: string;
	    supplierName: string;
	}
	export interface FreeReceiptNoteItem {
	    id: number;
	    receiptNoteId: number;
	    receiptNoteNumber: string;
	    date: string;
	    supplierCode: string;
	    supplierName: string;
	    fruitId: number;
	    fruitName: string;
	    packagingName: string;
	    price: number;
	    gross: number;
	    net: number;
	    received: number;
	    issued: number;
	    packagingMass: number;
	}
	export interface Freezing {
	    id: number;
	    number: number;
	    tunnel: string;
	    onDate: string;
	    onTime: string;
	    onTemperature: number;
	    onPerson: string;
	    offDate: string;
	    offTime: string;
	    offTemperature: number;
	    offPerson: string;
	    goodsTemperature1: number;
	    goodsTemperature2: number;
	    goodsTemperature3: number;
	    thawStart: string;
	    thawEnd: string;
	    thawTemperature: number;
	    thawOnPerson: string;
	    thawOffPerson: string;
	}
	export interface Fruit {
	    id: number;
	    name: string;
	    price: number;
	    packagingId: number;
	    packagingName: string;
	    packagingWeight: number;
	    frozenGoods: boolean;
	    vatRate: number;
	}
	export interface Info {
	    path: string;
	    sqliteVersion: string;
	    journalMode: string;
	    foreignKeys: boolean;
	    schemaVersion: number;
	}
	export interface LedgerEntry {
	    id: number;
	    purchasePointId: number;
	    purchasePointName: string;
	    date: string;
	    description: string;
	    debit: number;
	    credit: number;
	    automatic: boolean;
	}
	export interface Packaging {
	    id: number;
	    name: string;
	    weight: number;
	    frozenGoods: boolean;
	    oldPackaging: boolean;
	}
	export interface Pallet {
	    id: number;
	    number: string;
	    date: string;
	    fruitId: number;
	    fruitName: string;
	    palletWeight: number;
	    netMass: number;
	    packagingMass: number;
	    gross: number;
	    crates: number;
	    freezingId: number;
	    freezingNumber: number;
	}
	export interface PalletItem {
	    id: number;
	    palletId: number;
	    receiptNoteItemId: number;
	    receiptNoteId: number;
	    receiptNoteNumber: string;
	    receiptNoteDate: string;
	    supplierCode: string;
	    supplierName: string;
	    fruitId: number;
	    fruitName: string;
	    packagingName: string;
	    price: number;
	    gross: number;
	    net: number;
	    crates: number;
	    issued: number;
	    packagingMass: number;
	}
	export interface Payment {
	    id: number;
	    date: string;
	    supplierCode: string;
	    supplierName: string;
	    amount: number;
	    kind: string;
	    receiptNumber: string;
	    bankAccount: string;
	    note: string;
	}
	export interface PurchasePoint {
	    id: number;
	    name: string;
	}
	export interface ReceiptNote {
	    id: number;
	    number: string;
	    purchasePointId: number;
	    purchasePointName: string;
	    date: string;
	    supplierCode: string;
	    supplierName: string;
	    paymentDays: number;
	    paymentType: string;
	    note: string;
	}
	export interface ReceiptNoteItem {
	    id: number;
	    receiptNoteId: number;
	    fruitId: number;
	    fruitName: string;
	    packagingId: number;
	    packagingName: string;
	    packagingWeight: number;
	    price: number;
	    gross: number;
	    net: number;
	    vatRate: number;
	    newReceived: number;
	    newIssued: number;
	    oldReceived: number;
	    oldIssued: number;
	}
	export interface Setting {
	    key: string;
	    value: string;
	    updatedAt: string;
	}
	export interface Supplier {
	    code: string;
	    name: string;
	    address: string;
	    city: string;
	    phone: string;
	    registrationNumber: string;
	    decisionNumber: string;
	    bankAccount: string;
	    taxId: string;
	    farmId: string;
	    collectionPoint: number;
	}
	export interface SupplierBalance {
	    goodsValue: number;
	    financialPaid: number;
	    goodsPaid: number;
	    balance: number;
	    packagingReceivedNew: number;
	    packagingReceivedOld: number;
	    packagingIssuedNew: number;
	    packagingIssuedOld: number;
	}

}

export namespace tableexport {
	
	export interface Table {
	    title: string;
	    headers: string[];
	    rows: string[][];
	    numeric: boolean[];
	}

}

