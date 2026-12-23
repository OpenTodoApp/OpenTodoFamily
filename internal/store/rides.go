package store

import (
	"context"
	"errors"
)

// Ride says which appointment a chore belongs to, and on which way: "there" or "back", or that it is the "bag" for it.
type Ride struct {
	ChoreID, EventID, Way string
	// At is when the appointment began or ended, as the calendar said it, and Day where the chore was put for that.
	At, Day string
	// Source is the appointment's calendar and its name there, which stay when it moves.
	Source string
}

// Rides lists them all, by chore.
func (s *Store) Rides(ctx context.Context) (all map[string]Ride, err error) {
	rows, err := s.db.QueryContext(ctx, "SELECT chore_id, event_id, way, at, day, source FROM rides")
	if err != nil {
		return nil, err
	}
	defer func() { err = errors.Join(err, rows.Close()) }()
	all = map[string]Ride{}
	for rows.Next() {
		var r Ride
		if err := rows.Scan(&r.ChoreID, &r.EventID, &r.Way, &r.At, &r.Day, &r.Source); err != nil {
			return nil, err
		}
		all[r.ChoreID] = r
	}
	return all, rows.Err()
}

// SetRide writes one down, and forgets those of a month before. Bags stay: between two of them can be longer.
func (s *Store) SetRide(ctx context.Context, r Ride) error {
	_, err := s.db.ExecContext(ctx, "INSERT OR REPLACE INTO rides (chore_id, event_id, way, at, day, source) VALUES (?, ?, ?, ?, ?, ?)",
		r.ChoreID, r.EventID, r.Way, r.At, r.Day, r.Source)
	if err != nil {
		return err
	}
	_, err = s.db.ExecContext(ctx, "DELETE FROM rides WHERE way <> 'bag' AND day < date(?, '-31 days')", r.Day)
	return err
}
