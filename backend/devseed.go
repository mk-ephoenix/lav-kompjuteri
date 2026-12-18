package backend

import (
	"context"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// devSeed fills an empty database with sample data. It is nil in normal
// builds; devseed_dev.go sets it when the app is built with the `dev` tag,
// which `wails dev` does and `wails build` does not, so the shipped exe never
// contains or inserts sample data.
var devSeed func(ctx context.Context, db *database.DB) error

// dbFolder is the folder under the user's config dir that holds app.db.
// devseed_dev.go changes it to LavKompjuteriDev, so `wails dev` (and its
// sample data) never touches the database of an installed copy of the app.
var dbFolder = AppName
