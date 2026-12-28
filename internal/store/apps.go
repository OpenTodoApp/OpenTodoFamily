package store

import (
	"context"
	"database/sql"
	"errors"
)

// Apps returns what was last kept about the apps of someone who is signed in, or nothing.
func (s *Store) Apps(ctx context.Context, personID string) (value string, err error) {
	err = s.db.QueryRowContext(ctx, "SELECT apps FROM people WHERE id = ?", personID).Scan(&value)
	if errors.Is(err, sql.ErrNoRows) {
		err = ErrNotFound
	}
	return value, err
}

// SetApps keeps it for as long as the person is signed in with the same token.
func (s *Store) SetApps(ctx context.Context, p Person, value string) error {
	_, err := s.db.ExecContext(ctx, "UPDATE people SET apps = ? WHERE id = ? AND token_id = ?", value, p.ID, p.TokenID)
	return err
}
