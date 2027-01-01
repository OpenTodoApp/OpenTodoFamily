package store

import (
	"context"
	"database/sql"
	"errors"
)

// Language returns the language that someone who is signed in chose last, or nothing.
func (s *Store) Language(ctx context.Context, personID string) (lang string, err error) {
	err = s.db.QueryRowContext(ctx, "SELECT lang FROM people WHERE id = ?", personID).Scan(&lang)
	if errors.Is(err, sql.ErrNoRows) {
		err = ErrNotFound
	}
	return lang, err
}

// SetLanguage keeps it for as long as the person is signed in somewhere.
func (s *Store) SetLanguage(ctx context.Context, personID, lang string) error {
	_, err := s.db.ExecContext(ctx, "UPDATE people SET lang = ? WHERE id = ?", lang, personID)
	return err
}
