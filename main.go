// Command lav-kompjuteri is the Wails desktop app entry point. Keep it thin:
// window options, embedded frontend, lifecycle hooks and bindings. App logic
// lives in ./backend.
package main

import (
	"context"
	"embed"
	"encoding/json"
	"log"
	"os"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/runtime"

	"github.com/mk-ephoenix/lav-kompjuteri/backend"
)

// The built React app (frontend/dist) is compiled into the executable, so the
// app needs no web server and no network.
//
//go:embed all:frontend/dist
var assets embed.FS

// wails.json holds the product version shown in the footers and O programu.
//
//go:embed wails.json
var wailsConfig []byte

// productVersion reads info.productVersion from wails.json.
func productVersion() string {
	var cfg struct {
		Info struct {
			ProductVersion string `json:"productVersion"`
		} `json:"info"`
	}
	if err := json.Unmarshal(wailsConfig, &cfg); err != nil {
		log.Printf("reading wails.json: %v", err)
	}
	return cfg.Info.ProductVersion
}

func main() {
	// Errors also go to app.log next to the database, for support.
	closeLog := backend.StartLog()
	defer closeLog()

	app := backend.NewApp()
	backend.SetVersion(app, productVersion())

	err := wails.Run(&options.App{
		Title:     "Lav Kompjuteri",
		Width:     1200,
		Height:    800,
		MinWidth:  800,
		MinHeight: 600,
		// One running copy only: a second launch focuses the existing window
		// instead of opening the same database twice.
		SingleInstanceLock: &options.SingleInstanceLock{
			UniqueId: "f65c78c9-0041-42a8-a42f-b402b7144c85",
			OnSecondInstanceLaunch: func(options.SecondInstanceData) {
				ctx := backend.RuntimeContext(app)
				runtime.WindowUnminimise(ctx)
				runtime.Show(ctx)
			},
		},
		AssetServer: &assetserver.Options{
			Assets: assets,
		},
		BackgroundColour: &options.RGBA{R: 255, G: 255, B: 255, A: 1},
		OnStartup:        func(ctx context.Context) { backend.Startup(app, ctx) },
		// Closing the window asks "Zatvoriti program?" first (backend/close.go).
		OnBeforeClose: func(ctx context.Context) bool { return backend.BeforeClose(app, ctx) },
		OnShutdown:    func(ctx context.Context) { backend.Shutdown(app, ctx) },
		Bind:          []any{app},
	})
	if err != nil {
		log.Print(err)
		closeLog()
		os.Exit(1)
	}
}
