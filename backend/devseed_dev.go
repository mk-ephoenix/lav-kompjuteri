//go:build dev

package backend

import (
	"context"
	"slices"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

func init() {
	devSeed = seedSampleData
	// Development gets its own database file, so sample data can never end
	// up in the database an installed exe on the same machine uses.
	dbFolder = AppName + "Dev"
}

// seedSampleData fills each table that is empty with its sample rows, so
// `wails dev` starts with data to click through. Empty a table (or delete
// %AppData%\LavKompjuteriDev\app.db) and restart `wails dev` to get them back.
func seedSampleData(ctx context.Context, db *database.DB) error {
	// The list is newest first; SeedSuppliers makes the last row the newest.
	rows := slices.Clone(sampleSuppliers)
	slices.Reverse(rows)
	if _, err := db.SeedSuppliers(ctx, rows); err != nil {
		return err
	}
	if _, err := db.SeedPackaging(ctx, samplePackaging); err != nil {
		return err
	}
	_, err := db.SeedPurchasePoints(ctx, samplePurchasePoints)
	return err
}

// samplePurchasePoints are the purchase points from the old app's screenshot
// (docs/screens/purchase-point); its fourth row, without a name, is left out.
var samplePurchasePoints = []database.PurchasePoint{
	{Name: "Subotica"},
	{Name: "Caric"},
	{Name: "KOTRAZA"},
}

// samplePackaging is the packaging list from the old app's screenshot
// (docs/screens/packaging), plus one invented frozen-goods box so the
// "Ambalaža zamrznute robe" filter shows something.
var samplePackaging = []database.Packaging{
	{Name: "Gajba 6/1", Weight: 500},
	{Name: "Gajba 12/1", Weight: 1200},
	{Name: "Kartonska kutija", Weight: 500},
	{Name: "Drvena gajbica", Weight: 500},
	{Name: "GAJBA 4/1", Weight: 400, OldPackaging: true},
	{Name: "Gajbe 3/1-za organsku-", Weight: 400, OldPackaging: true},
	{Name: "Kartonska kutija 10 kg", Weight: 350, FrozenGoods: true},
}

// sampleSuppliers is invented data, newest first. Names, ID numbers and
// accounts are made up on purpose: the screenshots in docs/screens contain
// real people's data, which must not end up in the repository.
var sampleSuppliers = []database.Supplier{
	{Code: "300084", Name: "MARKOVIC PETAR", City: "KOCELJEVA", FarmID: "718500001001", RegistrationNumber: "0101970771018"},
	{Code: "300083", Name: "NIKOLIC JELENA", Address: "KRALJA PETRA I 12", City: "MACVANSKI PRICINOVIC", Phone: "064 111 2233", FarmID: "746300002002", RegistrationNumber: "1503982775021"},
	{Code: "300082", Name: "STOJANOVIC IVAN", City: "KORENITA", FarmID: "725500003003", RegistrationNumber: "2207975771034"},
	{Code: "300081", Name: "ILIC MILENA", City: "ZVEZDARA", FarmID: "791000004004", RegistrationNumber: "0905968776047"},
	{Code: "300080", Name: "PETROVIC DRAGAN", City: "VALJEVO", Phone: "014 222 333", FarmID: "708400005005", RegistrationNumber: "1812959770050"},
	{Code: "300079", Name: "JOVIC SNEZANA", Address: "GORNJA BUKOVICA", FarmID: "708400006006", RegistrationNumber: "0412961775063"},
	{Code: "300078", Name: "TOMIC ZORAN", Address: "JELENCA", FarmID: "746200007007", RegistrationNumber: "0606949770076"},
	{Code: "300077", Name: "RISTIC VESNA", City: "GUNJEVAC", FarmID: "744500008008", RegistrationNumber: "1508983775089"},
	{Code: "300076", Name: "LAZIC MILAN", Address: "POCERSKI METKOVIC", City: "SABAC", FarmID: "746400009009", RegistrationNumber: "0109971770092"},
	{Code: "300075", Name: "SIMIC BRANKO", City: "SABAC", FarmID: "746600010010", RegistrationNumber: "0811954770105"},
	{Code: "300074", Name: "ZZ VOCE PODRINJE", Address: "PODRINSKA BB", City: "15000 SABAC", BankAccount: "160-0000000123456-11", TaxID: "100123456", RegistrationNumber: "17123456"},
	{Code: "300073", Name: "DJORDJEVIC SAVA", Address: "MALA VRANJSKA", FarmID: "746300011011", RegistrationNumber: "2912934770118"},
	{Code: "300072", Name: "KOSTIC DEJAN", City: "KOCELJEVA", FarmID: "718400012012", RegistrationNumber: "1304976770121"},
	{Code: "30099", Name: "AGRO PROMET DOO", Address: "SABACKI PUT 17", City: "14000 VALJEVO", Phone: "014 555 666", BankAccount: "170-0000000234567-22", TaxID: "101234567", RegistrationNumber: "17234567"},
	{Code: "300071", Name: "MITROVIC DRAGANA", Address: "VLADIMIRCI", FarmID: "804200013013", RegistrationNumber: "0111948775134"},
	{Code: "300070", Name: "ZIVKOVIC RADOMIR", Address: "SVILEUVA", FarmID: "718500014014", RegistrationNumber: "2504972770147"},
	{Code: "57", Name: "PAVLOVIC MILOS", Address: "TUPANCI"},
	{Code: "300069", Name: "POPOVIC MIROSLAV", Address: "UBSKI PUT 40", City: "15220 KOCELJEVA", FarmID: "718500015015", DecisionNumber: "12/2025", RegistrationNumber: "1009953770150"},
	{Code: "300068", Name: "MAKSIMOVIC NEBOJSA", Address: "MILICINICA", RegistrationNumber: "0705980775163"},
	{Code: "8005", Name: "VOCAR VALJEVO DOO", Address: "VLADIKE NIKOLAJA 24", City: "14000 VALJEVO", BankAccount: "200-0000000345678-33", TaxID: "108345678", RegistrationNumber: "63456789"},
	{Code: "1562", Name: "FRUKTA DOO", Address: "ĐERDAPSKA BB", City: "14000 VALJEVO", BankAccount: "170-0000000456789-44", TaxID: "101456789"},
	{Code: "802", Name: "PLOD PROM", Address: "VALJEVSKA KAMENICA", City: "14000 VALJEVO", BankAccount: "160-0000000567890-55", TaxID: "107567890"},
	{Code: "321", Name: "RADOVANOVIC DRAGIC", Address: "SEDLARI", City: "14000 VALJEVO", BankAccount: "160-0000000678901-66", TaxID: "102678901"},
	{Code: "623", Name: "BERBA DRAGIJEVICA", Address: "DRAGIJEVICA BB", City: "14253 DRAGIJEVICA", BankAccount: "160-0000000789012-77", RegistrationNumber: "17789012"},
	{Code: "26014", Name: "SIMIC VESNA", Address: "KOCELJEVA", RegistrationNumber: "3001986775176"},
	{Code: "26013", Name: "PEJIC RADOVAN", Address: "RUMENKA", RegistrationNumber: "1605962770189"},
}
