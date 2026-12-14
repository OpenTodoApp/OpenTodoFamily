package store

import (
	"context"
	"encoding/json"
	"errors"
	"time"
)

const workspaceSetting = "workspace"

// Workspace returns the id of the connected OpenTodo workspace, or "" before setup.
func (s *Store) Workspace(ctx context.Context) (string, error) {
	id, err := s.setting(ctx, workspaceSetting)
	if errors.Is(err, ErrNotFound) {
		return "", nil
	}
	return string(id), err
}

// SetWorkspace connects the household to a workspace.
func (s *Store) SetWorkspace(ctx context.Context, id string) error {
	_, err := s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", workspaceSetting, []byte(id))
	return err
}

const listsSetting = "lists"

// Lists reads what SetLists wrote into lists, and leaves it as it is when nothing was written.
func (s *Store) Lists(ctx context.Context, lists any) error {
	text, err := s.setting(ctx, listsSetting)
	if errors.Is(err, ErrNotFound) {
		return nil
	}
	if err != nil {
		return err
	}
	return json.Unmarshal(text, lists)
}

// SetLists remembers which OpenTodo lists and fields belong to the household.
func (s *Store) SetLists(ctx context.Context, lists any) error {
	text, err := json.Marshal(lists)
	if err != nil {
		return err
	}
	_, err = s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", listsSetting, text)
	return err
}

// StandIn says that a repeating chore has someone else for one day, and who it goes back to.
type StandIn struct {
	ChoreID, Day string
	// AssigneeID and Who are the chore's usual holder, as OpenTodo writes it.
	AssigneeID, Who string
	PersonID        string
}

// StandIns lists them all, by chore.
func (s *Store) StandIns(ctx context.Context) (all map[string]StandIn, err error) {
	rows, err := s.db.QueryContext(ctx, "SELECT chore_id, day, assignee_id, who, person_id FROM stand_ins")
	if err != nil {
		return nil, err
	}
	defer func() { err = errors.Join(err, rows.Close()) }()
	all = map[string]StandIn{}
	for rows.Next() {
		var i StandIn
		if err := rows.Scan(&i.ChoreID, &i.Day, &i.AssigneeID, &i.Who, &i.PersonID); err != nil {
			return nil, err
		}
		all[i.ChoreID] = i
	}
	return all, rows.Err()
}

// SetStandIn writes one down, replacing the chore's earlier one.
func (s *Store) SetStandIn(ctx context.Context, i StandIn) error {
	_, err := s.db.ExecContext(ctx, "INSERT OR REPLACE INTO stand_ins (chore_id, day, assignee_id, who, person_id) VALUES (?, ?, ?, ?, ?)",
		i.ChoreID, i.Day, i.AssigneeID, i.Who, i.PersonID)
	return err
}

// EndStandIn forgets a chore's stand-in.
func (s *Store) EndStandIn(ctx context.Context, choreID string) error {
	_, err := s.db.ExecContext(ctx, "DELETE FROM stand_ins WHERE chore_id = ?", choreID)
	return err
}

// Tokens returns the people who are signed in somewhere, with their tokens.
func (s *Store) Tokens(ctx context.Context, now time.Time) (people []Person, err error) {
	rows, err := s.db.QueryContext(ctx, `SELECT id, name, token, token_id FROM people
		WHERE id IN (SELECT person_id FROM sign_ins WHERE used_at > ?) ORDER BY id`, now.Add(-Lasts).Unix())
	if err != nil {
		return nil, err
	}
	defer func() { err = errors.Join(err, rows.Close()) }()
	for rows.Next() {
		p, err := s.scanPerson(rows)
		if err != nil {
			return nil, err
		}
		people = append(people, *p)
	}
	return people, rows.Err()
}

// SharedList says with whom the app shared a list.
type SharedList struct {
	People   []string
	Everyone bool
}

// SharedLists gives them all, by list.
func (s *Store) SharedLists(ctx context.Context) (all map[string]SharedList, err error) {
	rows, err := s.db.QueryContext(ctx, "SELECT list_id, people, everyone FROM shared_lists")
	if err != nil {
		return nil, err
	}
	defer func() { err = errors.Join(err, rows.Close()) }()
	all = map[string]SharedList{}
	for rows.Next() {
		var id, people string
		var l SharedList
		if err := rows.Scan(&id, &people, &l.Everyone); err != nil {
			return nil, err
		}
		if err := json.Unmarshal([]byte(people), &l.People); err != nil {
			return nil, err
		}
		all[id] = l
	}
	return all, rows.Err()
}

// SetSharedList writes one down, replacing what was known.
func (s *Store) SetSharedList(ctx context.Context, listID string, l SharedList) error {
	people, err := json.Marshal(append([]string{}, l.People...))
	if err != nil {
		return err
	}
	_, err = s.db.ExecContext(ctx, "INSERT OR REPLACE INTO shared_lists (list_id, people, everyone) VALUES (?, ?, ?)", listID, string(people), l.Everyone)
	return err
}
