package backend

import "github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"

// ListFruits returns all fruits (vrste voća) with their VAT rate, ordered by
// name. TEMPORARY: the list comes from the dev seed until the Voće screen exists.
func (a *App) ListFruits() ([]database.Fruit, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListFruits(ctx)
}
