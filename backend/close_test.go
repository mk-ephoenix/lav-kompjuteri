package backend

import (
	"context"
	"errors"
	"testing"
)

func TestBeforeClose(t *testing.T) {
	tests := []struct {
		name     string
		printing bool
		answer   string
		err      error
		keepOpen bool
		message  string
	}{
		{"yes closes", false, "Yes", nil, false, closeQuestion},
		{"no keeps the app open", false, "No", nil, true, closeQuestion},
		{"dialog dismissed keeps the app open", false, "", nil, true, closeQuestion},
		{"dialog fails closes", false, "", errors.New("no window"), false, closeQuestion},
		{"while printing warns about the whole app", true, "No", nil, true, closeWhilePrinting},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			a := NewApp()
			a.SetPrintPreviewOpen(tt.printing)
			orig := askToClose
			t.Cleanup(func() { askToClose = orig })
			var asked string
			askToClose = func(_ context.Context, message string) (string, error) {
				asked = message
				return tt.answer, tt.err
			}

			if got := BeforeClose(a, context.Background()); got != tt.keepOpen {
				t.Errorf("BeforeClose = %v, want %v", got, tt.keepOpen)
			}
			if asked != tt.message {
				t.Errorf("asked %q, want %q", asked, tt.message)
			}
		})
	}

	a := NewApp()
	a.SetPrintPreviewOpen(true)
	a.SetPrintPreviewOpen(false)
	if a.printPreviewOpen.Load() {
		t.Error("print preview still marked open after SetPrintPreviewOpen(false)")
	}
}
