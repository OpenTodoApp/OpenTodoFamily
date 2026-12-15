package store

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/base64"
	"errors"
	"time"
)

// Helper is a link for someone of the home without an account. It acts with the token of its maker.
type Helper struct {
	PersonID, MakerID string
	Until             time.Time
}

func secret() string {
	raw := make([]byte, 32)
	_, _ = rand.Read(raw)
	return base64.RawURLEncoding.EncodeToString(raw)
}

// MakeHelper makes a person's link and returns its secret, which is not kept. Their link from before, and the devices
// that opened it, end.
func (s *Store) MakeHelper(ctx context.Context, h Helper) (string, error) {
	link := secret()
	return link, s.inTx(ctx, func(tx *sql.Tx) error {
		if _, err := tx.ExecContext(ctx, "DELETE FROM sign_ins WHERE helper = ?", h.PersonID); err != nil {
			return err
		}
		_, err := tx.ExecContext(ctx, `INSERT OR REPLACE INTO helpers (person_id, secret_hash, maker_id, until) VALUES (?, ?, ?, ?)`,
			h.PersonID, hash(link), h.MakerID, h.Until.Unix())
		return err
	})
}

// Helpers lists the links that are valid.
func (s *Store) Helpers(ctx context.Context, now time.Time) (list []Helper, err error) {
	rows, err := s.db.QueryContext(ctx, "SELECT person_id, maker_id, until FROM helpers WHERE until > ? ORDER BY person_id", now.Unix())
	if err != nil {
		return nil, err
	}
	defer func() { err = errors.Join(err, rows.Close()) }()
	for rows.Next() {
		var h Helper
		var until int64
		if err := rows.Scan(&h.PersonID, &h.MakerID, &until); err != nil {
			return nil, err
		}
		h.Until = time.Unix(until, 0)
		list = append(list, h)
	}
	return list, rows.Err()
}

// EndHelper ends a person's link and signs out the devices that opened it. It returns the people whose last sign-in that
// was, so that their tokens can be revoked.
func (s *Store) EndHelper(ctx context.Context, personID string) (gone []Person, err error) {
	err = s.inTx(ctx, func(tx *sql.Tx) error {
		_, err1 := tx.ExecContext(ctx, "DELETE FROM helpers WHERE person_id = ?", personID)
		_, err2 := tx.ExecContext(ctx, "DELETE FROM sign_ins WHERE helper = ?", personID)
		if err := errors.Join(err1, err2); err != nil {
			return err
		}
		gone, err = s.forgetAbsent(ctx, tx)
		return err
	})
	return gone, err
}

// OpenHelper signs a device in with a link and returns the secret for its cookie. A link that is wrong or over is not
// found.
func (s *Store) OpenHelper(ctx context.Context, link, device string, now time.Time) (string, error) {
	cookie := secret()
	return cookie, s.inTx(ctx, func(tx *sql.Tx) error {
		var h Helper
		var until int64
		err := tx.QueryRowContext(ctx, "SELECT person_id, maker_id, until FROM helpers WHERE secret_hash = ? AND until > ?",
			hash(link), now.Unix()).Scan(&h.PersonID, &h.MakerID, &until)
		if errors.Is(err, sql.ErrNoRows) {
			return ErrNotFound
		}
		if err != nil {
			return err
		}
		_, err = tx.ExecContext(ctx, `INSERT INTO sign_ins (secret_hash, person_id, shared, device, created_at, used_at, helper, until)
			VALUES (?, ?, TRUE, ?, ?, ?, ?, ?)`, hash(cookie), h.MakerID, device, now.Unix(), now.Unix(), h.PersonID, until)
		return err
	})
}
