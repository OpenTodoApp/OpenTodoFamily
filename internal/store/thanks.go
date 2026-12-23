package store

import (
	"context"
	"errors"
	"time"
)

// Thanks is a "thank you" from one person of the home to another.
type Thanks struct {
	ID   string `json:"id"`
	From string `json:"from"`
	To   string `json:"-"`
	At   int64  `json:"at"`
}

const weekCardSetting = "week card off"

// ThanksKept is how long a "thank you" waits to be seen.
const ThanksKept = 8 * 24 * time.Hour

// Thank writes one down; the same one twice is written once. Older ones than ThanksKept go.
func (s *Store) Thank(ctx context.Context, t Thanks, now time.Time) error {
	if _, err := s.db.ExecContext(ctx, "DELETE FROM thanks WHERE at < ?", now.Add(-ThanksKept).UnixMilli()); err != nil {
		return err
	}
	_, err := s.db.ExecContext(ctx, "INSERT INTO thanks (id, from_id, to_id, at) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO NOTHING", t.ID, t.From, t.To, t.At)
	return err
}

// Unthank takes one back.
func (s *Store) Unthank(ctx context.Context, id string) error {
	_, err := s.db.ExecContext(ctx, "DELETE FROM thanks WHERE id = ?", id)
	return err
}

// ThanksTo are those for a person of the last ThanksKept, the oldest first.
func (s *Store) ThanksTo(ctx context.Context, personID string, now time.Time) ([]Thanks, error) {
	rows, err := s.db.QueryContext(ctx, "SELECT id, from_id, to_id, at FROM thanks WHERE to_id = ? AND at >= ? ORDER BY at", personID, now.Add(-ThanksKept).UnixMilli())
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	all := []Thanks{}
	for rows.Next() {
		var t Thanks
		if err := rows.Scan(&t.ID, &t.From, &t.To, &t.At); err != nil {
			return nil, err
		}
		all = append(all, t)
	}
	return all, rows.Err()
}

// WeekCardOff says whether the home turned off the week at a glance.
func (s *Store) WeekCardOff(ctx context.Context) (bool, error) {
	v, err := s.setting(ctx, weekCardSetting)
	if errors.Is(err, ErrNotFound) {
		return false, nil
	}
	return string(v) == "1", err
}

// SetWeekCardOff turns it off for the home, or on again.
func (s *Store) SetWeekCardOff(ctx context.Context, off bool) error {
	v := "0"
	if off {
		v = "1"
	}
	_, err := s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", weekCardSetting, []byte(v))
	return err
}

const starsSetting = "stars on"

// StarsOn says whether the home turned each person's stars on.
func (s *Store) StarsOn(ctx context.Context) (bool, error) {
	v, err := s.setting(ctx, starsSetting)
	if errors.Is(err, ErrNotFound) {
		return false, nil
	}
	return string(v) == "1", err
}

// SetStarsOn turns them on for the home, or off again.
func (s *Store) SetStarsOn(ctx context.Context, on bool) error {
	v := "0"
	if on {
		v = "1"
	}
	_, err := s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", starsSetting, []byte(v))
	return err
}

const homesSetting = "homes"

// Homes are the names of the two homes and whether they are on, as they were given, or nil.
func (s *Store) Homes(ctx context.Context) ([]byte, error) {
	v, err := s.setting(ctx, homesSetting)
	if errors.Is(err, ErrNotFound) {
		return nil, nil
	}
	return v, err
}

// SetHomes keeps them.
func (s *Store) SetHomes(ctx context.Context, homes []byte) error {
	_, err := s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", homesSetting, homes)
	return err
}
