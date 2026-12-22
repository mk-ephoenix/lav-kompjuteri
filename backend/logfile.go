package backend

import (
	"io"
	"log"
	"os"
	"path/filepath"
)

// LogFileName is the log file next to app.db. Unexpected errors (the details
// behind "Čuvanje nije uspelo." and similar messages) are written there, so a
// user can send it for support; the installed exe has no console.
const LogFileName = "app.log"

// maxLogSize is the size at which the log is moved to app.log.1 (replacing an
// older one) and a new log is started, so at most about twice this is kept.
const maxLogSize = 1 << 20

// StartLog sends the standard logger to the log file in the app's config
// folder as well as to stderr, and returns a function that closes the file.
// If the file can't be opened, logging stays on stderr only.
func StartLog() func() {
	dir, err := os.UserConfigDir()
	if err != nil {
		log.Printf("log file: finding user config dir: %v", err)
		return func() {}
	}
	f, err := openLogFile(filepath.Join(dir, dbFolder, LogFileName), maxLogSize)
	if err != nil {
		log.Printf("log file: %v", err)
		return func() {}
	}
	log.SetOutput(io.MultiWriter(os.Stderr, f))
	return func() {
		log.SetOutput(os.Stderr)
		_ = f.Close()
	}
}

// openLogFile opens path for appending, creating its folder. A file already
// at least maxSize bytes long is first renamed to path + ".1"; if that fails
// (e.g. another copy of the app has it open), the old file is appended to.
func openLogFile(path string, maxSize int64) (*os.File, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return nil, err
	}
	if info, err := os.Stat(path); err == nil && info.Size() >= maxSize {
		_ = os.Remove(path + ".1")
		_ = os.Rename(path, path+".1")
	}
	return os.OpenFile(path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o600)
}
