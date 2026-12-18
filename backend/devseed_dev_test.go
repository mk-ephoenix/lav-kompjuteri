//go:build dev

package backend

import "testing"

// Run with: go test -tags dev ./backend/
func TestDevSeedFillsOnlyAnEmptyTable(t *testing.T) {
	a := newTestApp(t, nil)
	db, ctx, err := a.database()
	if err != nil {
		t.Fatal(err)
	}
	if devSeed == nil {
		t.Fatal("devSeed is nil in a dev build")
	}
	for range 2 { // the second run must not add anything
		if err := devSeed(ctx, db); err != nil {
			t.Fatalf("devSeed: %v", err)
		}
	}
	list, err := a.ListSuppliers()
	if err != nil || len(list) != len(sampleSuppliers) {
		t.Fatalf("ListSuppliers = %d rows, %v; want %d", len(list), err, len(sampleSuppliers))
	}
	if list[0].Code != sampleSuppliers[0].Code {
		t.Errorf("first row = %q, want %q (newest first)", list[0].Code, sampleSuppliers[0].Code)
	}
	packaging, err := a.ListPackaging()
	if err != nil || len(packaging) != len(samplePackaging) || packaging[0].Name != samplePackaging[0].Name {
		t.Errorf("ListPackaging = %+v, %v; want samplePackaging in order", packaging, err)
	}
	points, err := a.ListPurchasePoints()
	if err != nil || len(points) != len(samplePurchasePoints) || points[0].Name != samplePurchasePoints[0].Name {
		t.Errorf("ListPurchasePoints = %+v, %v; want samplePurchasePoints in order", points, err)
	}
}

func TestDevBuildUsesItsOwnDatabaseFolder(t *testing.T) {
	if dbFolder == AppName {
		t.Errorf("dbFolder = %q in a dev build, want a folder other than the installed app's", dbFolder)
	}
}
