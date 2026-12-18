export namespace backend {
	
	export interface Status {
	    ok: boolean;
	    error?: string;
	    database?: database.Info;
	}

}

export namespace database {
	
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
	export interface PurchasePoint {
	    id: number;
	    name: string;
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

}

