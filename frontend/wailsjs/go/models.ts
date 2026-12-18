export namespace backend {
	
	export interface ImportTable {
	    fileName: string;
	    rows: string[][];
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
	export interface Packaging {
	    id: number;
	    name: string;
	    weight: number;
	    frozenGoods: boolean;
	    oldPackaging: boolean;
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

