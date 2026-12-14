package store

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/push"
)

// Never is the Hour of a device that wants no daily notice.
const Never = -1

// Notice is a device that wants notifications.
type Notice struct {
	SignInID int64
	PersonID string
	Target   push.Target
	Lang     string
	Zone     string // the IANA name of where the device is
	Hour     int    // when to tell what the day has, or Never
	ToldOn   string // the last day it was told, there
}

func sealedFor(signInID int64) string { return fmt.Sprintf("notice %d", signInID) }

// SetNotice writes one down, replacing the sign-in's earlier one and whoever else used the same browser.
func (s *Store) SetNotice(ctx context.Context, n Notice) error {
	target, err := json.Marshal(n.Target)
	if err != nil {
		return err
	}
	return s.inTx(ctx, func(tx *sql.Tx) error {
		browser := hash(n.Target.Endpoint)
		if _, err := tx.ExecContext(ctx, "DELETE FROM notices WHERE endpoint_hash = ? OR sign_in_id = ?", browser, n.SignInID); err != nil {
			return err
		}
		_, err := tx.ExecContext(ctx, "INSERT INTO notices (sign_in_id, endpoint_hash, target, lang, zone, hour, told_on) VALUES (?, ?, ?, ?, ?, ?, ?)",
			n.SignInID, browser, s.key.seal(string(target), sealedFor(n.SignInID)), n.Lang, n.Zone, n.Hour, n.ToldOn)
		return err
	})
}

// EndNotice forgets that a device wants notifications.
func (s *Store) EndNotice(ctx context.Context, signInID int64) error {
	_, err := s.db.ExecContext(ctx, "DELETE FROM notices WHERE sign_in_id = ?", signInID)
	return err
}

// Told writes down that a device had its daily notice on day. It says false when it had it already.
func (s *Store) Told(ctx context.Context, signInID int64, day string) (bool, error) {
	result, err := s.db.ExecContext(ctx, "UPDATE notices SET told_on = ? WHERE sign_in_id = ? AND told_on <> ?", day, signInID, day)
	if err != nil {
		return false, err
	}
	n, err := result.RowsAffected()
	return n > 0, err
}

// Notice returns what one device wants, or ErrNotFound.
func (s *Store) Notice(ctx context.Context, signInID int64) (*Notice, error) {
	n, err := s.scanNotice(s.db.QueryRowContext(ctx, noticeColumns+" WHERE notices.sign_in_id = ?", signInID))
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	return n, err
}

// Notices returns all the devices that want notifications and are still signed in.
func (s *Store) Notices(ctx context.Context, now time.Time) (all []Notice, err error) {
	rows, err := s.db.QueryContext(ctx, noticeColumns+" WHERE sign_ins.used_at > ? ORDER BY notices.sign_in_id", now.Add(-Lasts).Unix())
	if err != nil {
		return nil, err
	}
	defer func() { err = errors.Join(err, rows.Close()) }()
	for rows.Next() {
		n, err := s.scanNotice(rows)
		if err != nil {
			return nil, err
		}
		all = append(all, *n)
	}
	return all, rows.Err()
}

const noticeColumns = `SELECT notices.sign_in_id, sign_ins.person_id, target, lang, zone, hour, told_on
	FROM notices JOIN sign_ins ON sign_ins.id = notices.sign_in_id`

func (s *Store) scanNotice(row scanner) (*Notice, error) {
	var n Notice
	var sealed []byte
	if err := row.Scan(&n.SignInID, &n.PersonID, &sealed, &n.Lang, &n.Zone, &n.Hour, &n.ToldOn); err != nil {
		return nil, err
	}
	target, err := s.key.open(sealed, sealedFor(n.SignInID))
	if err != nil {
		return nil, err
	}
	return &n, json.Unmarshal([]byte(target), &n.Target)
}

// Person returns someone who is signed in somewhere, or ErrNotFound.
func (s *Store) Person(ctx context.Context, id string) (p *Person, err error) {
	err = s.inTx(ctx, func(tx *sql.Tx) error {
		p, err = s.person(ctx, tx, id)
		return err
	})
	return p, err
}

const pushKey = "push_key"

// PushKey returns the key that signs notifications, and makes it the first time.
func (s *Store) PushKey(ctx context.Context) (string, error) {
	sealed, err := s.setting(ctx, pushKey)
	if errors.Is(err, ErrNotFound) {
		made, err := push.NewKey()
		if err != nil {
			return "", err
		}
		_, err = s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?)", pushKey, s.key.seal(made, pushKey))
		return made, err
	}
	if err != nil {
		return "", err
	}
	return s.key.open(sealed, pushKey)
}
