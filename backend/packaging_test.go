package backend

import (
	"context"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

func TestPackagingBindings(t *testing.T) {
	a := newTestApp(t, nil)

	p, err := a.CreatePackaging(database.Packaging{Name: "Gajba 6/1", Weight: 500})
	if err != nil {
		t.Fatalf("CreatePackaging: %v", err)
	}
	p.OldPackaging = true
	if _, err := a.UpdatePackaging(p); err != nil {
		t.Fatalf("UpdatePackaging: %v", err)
	}
	list, err := a.ListPackaging()
	if err != nil || len(list) != 1 || !list[0].OldPackaging {
		t.Fatalf("ListPackaging = %+v, %v", list, err)
	}
	if err := a.DeletePackaging(p.ID); err != nil {
		t.Fatalf("DeletePackaging: %v", err)
	}
}

// The packaging screen shows these messages as they are.
func TestPackagingErrorMessages(t *testing.T) {
	a := newTestApp(t, nil)

	tests := []struct {
		name string
		run  func() error
		want string
	}{
		{"empty name", func() error { _, err := a.CreatePackaging(database.Packaging{Name: " "}); return err }, "Unesite naziv ambalaže."},
		{"negative weight", func() error { _, err := a.CreatePackaging(database.Packaging{Name: "A", Weight: -5}); return err }, "Težina mora biti broj veći ili jednak nuli."},
		{"missing on update", func() error { _, err := a.UpdatePackaging(database.Packaging{ID: 7, Name: "A"}); return err }, "Ambalaža sa ID 7 ne postoji."},
		{"missing on delete", func() error { return a.DeletePackaging(7) }, "Ambalaža sa ID 7 ne postoji."},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.run(); err == nil || err.Error() != tt.want {
				t.Errorf("err = %v, want %q", err, tt.want)
			}
		})
	}

	broken := newTestApp(t, context.DeadlineExceeded)
	if _, err := broken.CreatePackaging(database.Packaging{Name: "A"}); err == nil || err.Error() != saveFailed {
		t.Errorf("CreatePackaging without database: err = %v, want %q", err, saveFailed)
	}
}
