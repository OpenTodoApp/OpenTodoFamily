package store

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"errors"
	"time"
)

// Lasts is how long a sign-in stays valid after its last use.
const Lasts = 90 * 24 * time.Hour

// touchEvery limits how often the last use is written down.
const touchEvery = time.Hour

// Person is someone with an OpenTodo account who is signed in somewhere.
type Person struct {
	ID, Name string
	// Token is the OpenTodo token, TokenID its id there. Never log them or send them to a browser.
	Token, TokenID string
}

// SignIn is one device.
type SignIn struct {
	ID       int64
	PersonID string
	// Shared is a screen that the whole home uses.
	Shared bool
	Device string
	// Helper is the person whose link opened it, who has no account. Until is when it ends, if it does.
	Helper            string
	Until             time.Time
	CreatedAt, UsedAt time.Time
}

func hash(secret string) []byte {
	sum := sha256.Sum256([]byte(secret))
	return sum[:]
}

// Create signs a person in on a device and returns the secret for its cookie, which is not kept. When the person already
// had another token, it is replaced, and returned as old so that the caller can revoke it.
func (s *Store) Create(ctx context.Context, p Person, device string, now time.Time) (secret string, old *Person, err error) {
	raw := make([]byte, 32)
	_, _ = rand.Read(raw)
	secret = base64.RawURLEncoding.EncodeToString(raw)
	err = s.inTx(ctx, func(tx *sql.Tx) error {
		before, err := s.person(ctx, tx, p.ID)
		if err != nil && !errors.Is(err, ErrNotFound) {
			return err
		}
		if before != nil && before.TokenID != p.TokenID {
			old = before
		}
		if _, err := tx.ExecContext(ctx, `INSERT INTO people (id, name, token, token_id) VALUES (?, ?, ?, ?)
			ON CONFLICT (id) DO UPDATE SET name = excluded.name, token = excluded.token, token_id = excluded.token_id, apps = ''`,
			p.ID, p.Name, s.key.seal(p.Token, p.ID), p.TokenID); err != nil {
			return err
		}
		_, err = tx.ExecContext(ctx, `INSERT INTO sign_ins (secret_hash, person_id, shared, device, created_at, used_at)
			VALUES (?, ?, FALSE, ?, ?, ?)`, hash(secret), p.ID, device, now.Unix(), now.Unix())
		return err
	})
	if err != nil {
		return "", nil, err
	}
	return secret, old, nil
}

// ShareDevice makes a device a screen of the whole home, which is told nothing that is for one person.
func (s *Store) ShareDevice(ctx context.Context, id int64) error {
	return s.inTx(ctx, func(tx *sql.Tx) error {
		_, err1 := tx.ExecContext(ctx, "UPDATE sign_ins SET shared = TRUE WHERE id = ?", id)
		_, err2 := tx.ExecContext(ctx, "DELETE FROM notices WHERE sign_in_id = ?", id)
		return errors.Join(err1, err2)
	})
}

// Find returns the sign-in of a cookie's secret and its person, and notes the use. An expired one is not found.
func (s *Store) Find(ctx context.Context, secret string, now time.Time) (*SignIn, *Person, error) {
	var signIn *SignIn
	var person *Person
	err := s.inTx(ctx, func(tx *sql.Tx) (err error) {
		signIn, err = scan(tx.QueryRowContext(ctx, columns+" WHERE secret_hash = ? AND used_at > ? AND (until = 0 OR until > ?)",
			hash(secret), now.Add(-Lasts).Unix(), now.Unix()))
		if err != nil {
			return err
		}
		if now.Sub(signIn.UsedAt) >= touchEvery {
			if _, err := tx.ExecContext(ctx, "UPDATE sign_ins SET used_at = ? WHERE id = ?", now.Unix(), signIn.ID); err != nil {
				return err
			}
			signIn.UsedAt = now
		}
		person, err = s.person(ctx, tx, signIn.PersonID)
		return err
	})
	if err != nil {
		return nil, nil, err
	}
	return signIn, person, nil
}

// List returns a person's devices that are still signed in, the last used first.
func (s *Store) List(ctx context.Context, personID string, now time.Time) (list []SignIn, err error) {
	rows, err := s.db.QueryContext(ctx, columns+" WHERE person_id = ? AND helper = '' AND used_at > ? ORDER BY used_at DESC, id DESC",
		personID, now.Add(-Lasts).Unix())
	if err != nil {
		return nil, err
	}
	defer func() { err = errors.Join(err, rows.Close()) }()
	for rows.Next() {
		signIn, err := scan(rows)
		if err != nil {
			return nil, err
		}
		list = append(list, *signIn)
	}
	return list, rows.Err()
}

// End signs out one of a person's devices. When it was their last, their token is forgotten here and returned, so that
// the caller can revoke it in OpenTodo.
func (s *Store) End(ctx context.Context, personID string, id int64) (last *Person, err error) {
	err = s.inTx(ctx, func(tx *sql.Tx) error {
		result, err := tx.ExecContext(ctx, "DELETE FROM sign_ins WHERE id = ? AND person_id = ?", id, personID)
		if err != nil {
			return err
		}
		if n, err := result.RowsAffected(); err != nil || n == 0 {
			return errors.Join(err, ErrNotFound)
		}
		gone, err := s.forgetAbsent(ctx, tx)
		if len(gone) > 0 {
			last = &gone[0]
		}
		return err
	})
	if err != nil {
		return nil, err
	}
	return last, nil
}

// EndPerson signs a person out everywhere and forgets their token, as when they leave the home. Someone who was signed in
// is returned.
func (s *Store) EndPerson(ctx context.Context, id string) (gone *Person, err error) {
	gone, err1 := s.scanPerson(s.db.QueryRowContext(ctx, "DELETE FROM people WHERE id = ? RETURNING id, name, token, token_id", id)) // sign-ins and notices go with them
	if errors.Is(err1, ErrNotFound) {
		gone, err1 = nil, nil
	}
	_, err2 := s.db.ExecContext(ctx, "DELETE FROM helpers WHERE person_id = ?", id)
	_, err3 := s.db.ExecContext(ctx, "DELETE FROM sign_ins WHERE helper = ?", id)
	return gone, errors.Join(err1, err2, err3)
}

// Refused says that OpenTodo no longer accepts a person's token. It signs them out everywhere, unless another device has
// brought a newer token since: that one is returned instead.
func (s *Store) Refused(ctx context.Context, p Person) (newer *Person, err error) {
	err = s.inTx(ctx, func(tx *sql.Tx) error {
		now, err := s.person(ctx, tx, p.ID)
		if errors.Is(err, ErrNotFound) {
			return nil
		}
		if err != nil {
			return err
		}
		if now.Token != p.Token {
			newer = now
			return nil
		}
		_, err = tx.ExecContext(ctx, "DELETE FROM people WHERE id = ?", p.ID)
		return err
	})
	return newer, err
}

// EndExpired removes the sign-ins nobody used for too long, and returns the people whose last one it was.
func (s *Store) EndExpired(ctx context.Context, now time.Time) (gone []Person, err error) {
	err = s.inTx(ctx, func(tx *sql.Tx) error {
		if _, err := tx.ExecContext(ctx, "DELETE FROM sign_ins WHERE used_at <= ? OR until BETWEEN 1 AND ?", now.Add(-Lasts).Unix(), now.Unix()); err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx, "DELETE FROM helpers WHERE until <= ?", now.Unix()); err != nil {
			return err
		}
		gone, err = s.forgetAbsent(ctx, tx)
		return err
	})
	return gone, err
}

// EndAll signs everyone out and returns them, so that their tokens can be revoked.
func (s *Store) EndAll(ctx context.Context) (gone []Person, err error) {
	err = s.inTx(ctx, func(tx *sql.Tx) error {
		if _, err := tx.ExecContext(ctx, "DELETE FROM sign_ins"); err != nil {
			return err
		}
		gone, err = s.forgetAbsent(ctx, tx)
		return err
	})
	return gone, err
}

// forgetAbsent deletes the people who are signed in nowhere.
func (s *Store) forgetAbsent(ctx context.Context, tx *sql.Tx) (gone []Person, err error) {
	rows, err := tx.QueryContext(ctx, "DELETE FROM people WHERE id NOT IN (SELECT person_id FROM sign_ins) RETURNING id, name, token, token_id")
	if err != nil {
		return nil, err
	}
	defer func() { err = errors.Join(err, rows.Close()) }()
	for rows.Next() {
		p, err := s.scanPerson(rows)
		if err != nil {
			return nil, err
		}
		gone = append(gone, *p)
	}
	return gone, rows.Err()
}

func (s *Store) person(ctx context.Context, tx *sql.Tx, id string) (*Person, error) {
	return s.scanPerson(tx.QueryRowContext(ctx, "SELECT id, name, token, token_id FROM people WHERE id = ?", id))
}

type scanner interface{ Scan(...any) error }

func (s *Store) scanPerson(row scanner) (*Person, error) {
	var p Person
	var sealed []byte
	err := row.Scan(&p.ID, &p.Name, &sealed, &p.TokenID)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	p.Token, err = s.key.open(sealed, p.ID)
	return &p, err
}

const columns = "SELECT id, person_id, shared, device, created_at, used_at, helper, until FROM sign_ins"

func scan(row scanner) (*SignIn, error) {
	var i SignIn
	var created, used, until int64
	err := row.Scan(&i.ID, &i.PersonID, &i.Shared, &i.Device, &created, &used, &i.Helper, &until)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	i.CreatedAt, i.UsedAt = time.Unix(created, 0), time.Unix(used, 0)
	if until > 0 {
		i.Until = time.Unix(until, 0)
	}
	return &i, err
}
