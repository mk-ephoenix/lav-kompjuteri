package backend

import (
	"context"
	"log"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// Text of the question shown when the user closes the main window
// (docs/screens/COMMON.md, "Window").
const (
	closeTitle    = "Lav Kompjuteri"
	closeQuestion = "Zatvoriti program?"
	// While printing, the print preview is drawn inside the app window, so
	// its X looks like it would close only the preview.
	closeWhilePrinting = "Otvoren je pregled štampe. Ovo zatvara ceo program, ne samo štampu.\n\nZatvoriti program?"
)

// askToClose shows message and returns the button the user chose ("Yes" or
// "No"). A variable so tests can answer without a real window.
var askToClose = func(ctx context.Context, message string) (string, error) {
	return runtime.MessageDialog(ctx, runtime.MessageDialogOptions{
		Type:    runtime.QuestionDialog,
		Title:   closeTitle,
		Message: message,
		// Enter / Space keep the app open; closing needs a deliberate "Yes".
		DefaultButton: "No",
	})
}

// SetPrintPreviewOpen is called by the frontend when the print preview opens
// and closes (window beforeprint / afterprint), so the close question can say
// that the whole app would close.
func (a *App) SetPrintPreviewOpen(open bool) {
	a.printPreviewOpen.Store(open)
}

// BeforeClose is passed to Wails as OnBeforeClose: closing the window (its X,
// Alt+F4, the taskbar) first asks for confirmation, because the X stays
// visible while the print preview is open and is easy to click by mistake.
// It returns true to keep the app open. It is a package function, not a
// method, so Wails does not expose it to the frontend.
func BeforeClose(a *App, ctx context.Context) (keepOpen bool) {
	message := closeQuestion
	if a.printPreviewOpen.Load() {
		message = closeWhilePrinting
	}
	answer, err := askToClose(ctx, message)
	if err != nil {
		// Never trap the user in the app: if the question can't be shown, close.
		log.Printf("asking to close: %v", err)
		return false
	}
	return answer != "Yes"
}
