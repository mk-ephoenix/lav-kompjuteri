package backend

// SetVersion stores the app's version (wails.json → info.productVersion, read
// by main.go). A package function, not a method, so Wails does not bind it.
func SetVersion(a *App, version string) {
	a.version = version
}

// Version returns the running app's version for the footers and O programu;
// "dev" when main.go did not set one (tests).
func (a *App) Version() string {
	if a.version == "" {
		return "dev"
	}
	return a.version
}
