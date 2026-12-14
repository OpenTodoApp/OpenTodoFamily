package store

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"errors"
)

func photoOwner(personID string) string { return "photo " + personID }

// Photos returns a short hash of everyone's photo, by person. The home's own picture is kept like a person's.
func (s *Store) Photos(ctx context.Context) (all map[string]string, err error) {
	rows, err := s.db.QueryContext(ctx, "SELECT person_id, hash FROM photos")
	if err != nil {
		return nil, err
	}
	defer func() { err = errors.Join(err, rows.Close()) }()
	all = map[string]string{}
	for rows.Next() {
		var person, hash string
		if err := rows.Scan(&person, &hash); err != nil {
			return nil, err
		}
		all[person] = hash
	}
	return all, rows.Err()
}

// Photo returns a person's photo, or nil.
func (s *Store) Photo(ctx context.Context, personID string) ([]byte, error) {
	var sealed []byte
	err := s.db.QueryRowContext(ctx, "SELECT photo FROM photos WHERE person_id = ?", personID).Scan(&sealed)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	photo, err := s.key.open(sealed, photoOwner(personID))
	return []byte(photo), err
}

// SetPhoto keeps a person's photo, or forgets it when photo is empty.
func (s *Store) SetPhoto(ctx context.Context, personID string, photo []byte) error {
	if len(photo) == 0 {
		_, err := s.db.ExecContext(ctx, "DELETE FROM photos WHERE person_id = ?", personID)
		return err
	}
	sum := sha256.Sum256(photo)
	_, err := s.db.ExecContext(ctx, "INSERT OR REPLACE INTO photos (person_id, photo, hash) VALUES (?, ?, ?)",
		personID, s.key.seal(string(photo), photoOwner(personID)), hex.EncodeToString(sum[:6]))
	return err
}
