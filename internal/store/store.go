// Package store keeps what OpenTodo cannot: who is signed in on which device, their encrypted OpenTodo tokens, which
// lists belong to the household, and which devices want notifications; and people's photos. Chores and shopping are never stored here.
package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io/fs"
	"net/url"
	"os"
	"path/filepath"

	_ "modernc.org/sqlite" // the "sqlite" driver
)

// Store is safe for use by several goroutines.
type Store struct {
	db  *sql.DB
	key *Key
}

// ErrNotFound says that there is no such row.
var ErrNotFound = errors.New("not found")

// migrations run in order, once each. Add to the end; never change one that was released.
var migrations = []string{
	`CREATE TABLE settings (name TEXT PRIMARY KEY, value BLOB NOT NULL) STRICT;
	 CREATE TABLE people (
	   id TEXT PRIMARY KEY, -- the OpenTodo user
	   name TEXT NOT NULL,
	   token BLOB NOT NULL, -- sealed for this person
	   token_id TEXT NOT NULL
	 ) STRICT;
	 CREATE TABLE sign_ins (
	   id INTEGER PRIMARY KEY,
	   secret_hash BLOB NOT NULL UNIQUE,
	   person_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
	   shared INTEGER NOT NULL,
	   device TEXT NOT NULL,
	   created_at INTEGER NOT NULL,
	   used_at INTEGER NOT NULL
	 ) STRICT;
	 CREATE INDEX sign_ins_person ON sign_ins(person_id);`,
	`CREATE TABLE stand_ins ( -- a repeating chore that has someone else for its open day, and whom to put back
	   chore_id TEXT PRIMARY KEY,
	   day TEXT NOT NULL,
	   assignee_id TEXT NOT NULL,
	   who TEXT NOT NULL,
	   person_id TEXT NOT NULL -- whose token made the change
	 ) STRICT;`,
	`CREATE TABLE shared_lists ( -- with whom the app shared a list: OpenTodo does not tell this to a token
	   list_id TEXT PRIMARY KEY,
	   people TEXT NOT NULL, -- a JSON list of OpenTodo users
	   everyone INTEGER NOT NULL
	 ) STRICT;`,
	`CREATE TABLE notices ( -- the devices that want notifications
	   sign_in_id INTEGER PRIMARY KEY REFERENCES sign_ins(id) ON DELETE CASCADE,
	   endpoint_hash BLOB NOT NULL UNIQUE, -- one browser is told about one person
	   target BLOB NOT NULL, -- where and with which keys, sealed for the sign-in
	   lang TEXT NOT NULL,
	   zone TEXT NOT NULL,
	   hour INTEGER NOT NULL, -- of the daily one, or -1
	   told_on TEXT NOT NULL -- the day of the last daily one
	 ) STRICT;`,
	`ALTER TABLE stand_ins ADD COLUMN away INTEGER NOT NULL DEFAULT 0; -- the app chose the stand-in, as its holder is away`,
	`CREATE TABLE calendars ( -- whose a calendar of OpenTodo is; those that are everyone's are not here
	   calendar_id TEXT PRIMARY KEY,
	   person_id TEXT NOT NULL
	 ) STRICT;`,
	`CREATE TABLE photos (
	   person_id TEXT PRIMARY KEY, -- of someone with or without an account
	   photo BLOB NOT NULL, -- sealed
	   hash TEXT NOT NULL -- tells one photo from the next
	 ) STRICT;`,
	`CREATE TABLE rides (
	   chore_id TEXT PRIMARY KEY,
	   event_id TEXT NOT NULL,
	   way TEXT NOT NULL,
	   at TEXT NOT NULL,
	   day TEXT NOT NULL
	 ) STRICT;`,
	`ALTER TABLE rides ADD COLUMN source TEXT NOT NULL DEFAULT ''; -- how the appointment is found when it has another id`,
	`CREATE TABLE helpers ( -- a link for someone without an account
	   person_id TEXT PRIMARY KEY, -- of the home, without an account
	   secret_hash BLOB NOT NULL UNIQUE,
	   maker_id TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE, -- whose token it acts with
	   until INTEGER NOT NULL
	 ) STRICT;
	 ALTER TABLE sign_ins ADD COLUMN helper TEXT NOT NULL DEFAULT ''; -- opened with the link of this person
	 ALTER TABLE sign_ins ADD COLUMN until INTEGER NOT NULL DEFAULT 0; -- 0: until it is not used for long`,
	`CREATE TABLE thanks ( -- "thank you", from one person of the home to another, kept for some days
	   id TEXT PRIMARY KEY, -- the app's own, so that it is said once
	   from_id TEXT NOT NULL,
	   to_id TEXT NOT NULL,
	   at INTEGER NOT NULL -- milliseconds
	 ) STRICT;
	 CREATE INDEX thanks_to ON thanks (to_id, at);`,
	`CREATE TABLE inbox ( -- what an app on a phone will read, instead of being sent it: a kind of notice, never its words
	   sign_in_id INTEGER NOT NULL REFERENCES sign_ins(id) ON DELETE CASCADE,
	   kind TEXT NOT NULL,
	   at INTEGER NOT NULL, -- seconds
	   PRIMARY KEY (sign_in_id, kind)
	 ) STRICT;`,
	`ALTER TABLE people ADD COLUMN apps TEXT NOT NULL DEFAULT ''; -- their other apps, as OpenTodo last listed them (JSON)`,
	`ALTER TABLE people ADD COLUMN lang TEXT NOT NULL DEFAULT ''; -- the language they chose last, for a device that has none`,
}

const (
	databaseFile = "family.db"
	keyFile      = "secret.key"
	keyCheck     = "key_check"
)

// Open opens or creates the database in dir. keyPath is the key's file, or empty for one beside the database, which is
// created with a new database only. created says that a key was made just now.
func Open(ctx context.Context, dir, keyPath string) (s *Store, created bool, err error) {
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return nil, false, err
	}
	if err := writable(dir); err != nil {
		return nil, false, err
	}
	path := filepath.Join(dir, databaseFile)
	_, statErr := os.Stat(path)
	fresh := errors.Is(statErr, os.ErrNotExist)
	if statErr != nil && !fresh {
		return nil, false, statErr
	}
	own := keyPath == ""
	if own {
		keyPath = filepath.Join(dir, keyFile)
	}
	key, err := ReadKey(keyPath)
	if errors.Is(err, ErrNoKey) && own && fresh {
		key, err = CreateKey(keyPath)
		created = true
	}
	if errors.Is(err, ErrNoKey) {
		return nil, false, fmt.Errorf("%s is missing: put back the key this database was made with, "+
			"or move %s away to start again, and everyone signs in anew", keyPath, path)
	}
	if err != nil {
		return nil, false, err
	}

	query := url.Values{"_pragma": {"busy_timeout(5000)", "foreign_keys(1)", "journal_mode(WAL)", "secure_delete(1)"}, "_txlock": {"immediate"}}
	db, err := sql.Open("sqlite", "file:"+(&url.URL{Path: path}).EscapedPath()+"?"+query.Encode())
	if err != nil {
		return nil, false, err
	}
	db.SetMaxOpenConns(1) // a handful of small rows: one connection is simplest, and quick enough
	s = &Store{db: db, key: key}
	if err := s.prepare(ctx); err != nil {
		return nil, false, errors.Join(err, db.Close())
	}
	return s, created, os.Chmod(path, 0o600)
}

// writable says what to do when the folder belongs to someone else, as a folder of the host does that Docker made.
func writable(dir string) error {
	f, err := os.CreateTemp(dir, ".try-")
	if errors.Is(err, fs.ErrPermission) {
		me := fmt.Sprintf("%d:%d", os.Getuid(), os.Getgid())
		return fmt.Errorf("cannot write to %s, because this app runs as user %s and the folder is not theirs. "+
			"If it is a folder of your server, run there: sudo chown -R %s <the folder>. Or use a Docker volume instead", dir, me, me)
	}
	if err != nil {
		return err
	}
	return errors.Join(f.Close(), os.Remove(f.Name()))
}

func (s *Store) prepare(ctx context.Context) error {
	var version int
	if err := s.db.QueryRowContext(ctx, "PRAGMA user_version").Scan(&version); err != nil {
		return err
	}
	if version > len(migrations) {
		return fmt.Errorf("the database is from a newer version of the app (%d, this one knows %d)", version, len(migrations))
	}
	if version > 0 { // before anything is changed
		sealed, err := s.setting(ctx, keyCheck)
		if err != nil {
			return err
		}
		if _, err := s.key.open(sealed, keyCheck); err != nil {
			return errors.New("the key file is not the one this database was made with: put the right one back")
		}
	}
	for i, migration := range migrations[version:] {
		err := s.inTx(ctx, func(tx *sql.Tx) error {
			if _, err := tx.ExecContext(ctx, migration); err != nil {
				return err
			}
			if version+i == 0 {
				if _, err := tx.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?)", keyCheck, s.key.seal(keyCheck, keyCheck)); err != nil {
					return err
				}
			}
			_, err := tx.ExecContext(ctx, fmt.Sprintf("PRAGMA user_version = %d", version+i+1))
			return err
		})
		if err != nil {
			return fmt.Errorf("migration %d: %w", version+i+1, err)
		}
	}
	return nil
}

// Close closes the database.
func (s *Store) Close() error { return s.db.Close() }

func (s *Store) inTx(ctx context.Context, do func(*sql.Tx) error) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	if err := do(tx); err != nil {
		return errors.Join(err, tx.Rollback())
	}
	return tx.Commit()
}

func (s *Store) setting(ctx context.Context, name string) (value []byte, err error) {
	err = s.db.QueryRowContext(ctx, "SELECT value FROM settings WHERE name = ?", name).Scan(&value)
	if errors.Is(err, sql.ErrNoRows) {
		err = ErrNotFound
	}
	return value, err
}
