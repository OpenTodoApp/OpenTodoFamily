package store

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"net/url"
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

const addressSetting = "opentodo_address"

// OpenTodoAddress returns the address that was given in the app, or nil.
func (s *Store) OpenTodoAddress(ctx context.Context) (*url.URL, error) {
	address, err := s.setting(ctx, addressSetting)
	if errors.Is(err, ErrNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return url.Parse(string(address))
}

// SetOpenTodoAddress remembers where OpenTodo is.
func (s *Store) SetOpenTodoAddress(ctx context.Context, address *url.URL) error {
	_, err := s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", addressSetting, []byte(address.String()))
	return err
}

const publicSetting = "public_address"

// PublicAddress returns the address where the home was connected, or nil.
func (s *Store) PublicAddress(ctx context.Context) (*url.URL, error) {
	address, err := s.setting(ctx, publicSetting)
	if errors.Is(err, ErrNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return url.Parse(string(address))
}

// SetPublicAddress remembers where people open the app.
func (s *Store) SetPublicAddress(ctx context.Context, address *url.URL) error {
	_, err := s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", publicSetting, []byte(address.String()))
	return err
}

// Disconnect forgets the workspace, all that belongs to it, and everyone's sign-in.
func (s *Store) Disconnect(ctx context.Context) error {
	return s.inTx(ctx, func(tx *sql.Tx) error {
		for _, table := range []string{"people", "stand_ins", "shared_lists", "calendars", "photos", "rides"} { // sign-ins and notices go with the people
			if _, err := tx.ExecContext(ctx, "DELETE FROM "+table); err != nil {
				return err
			}
		}
		_, err := tx.ExecContext(ctx, "DELETE FROM settings WHERE name IN (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", workspaceSetting, listsSetting, membersSetting, colourSetting, mealieSetting, starsNameSetting, starsWaitSetting, holidaysSetting, schoolSetting, rewardsSetting, cartSetting, looseSetting, plainSetting)
		return err
	})
}

const colourSetting = "colour"

// Colour returns the one the home chose, or "".
func (s *Store) Colour(ctx context.Context) (string, error) {
	colour, err := s.setting(ctx, colourSetting)
	if errors.Is(err, ErrNotFound) {
		return "", nil
	}
	return string(colour), err
}

// SetColour remembers the one the home chose, or "" for none.
func (s *Store) SetColour(ctx context.Context, colour string) error {
	_, err := s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", colourSetting, []byte(colour))
	return err
}

const plainSetting = "nothing behind the titles"

// Plain says whether the home wants no picture behind the titles.
func (s *Store) Plain(ctx context.Context) (bool, error) {
	v, err := s.setting(ctx, plainSetting)
	if errors.Is(err, ErrNotFound) {
		return false, nil
	}
	return string(v) == "1", err
}

// SetPlain takes the picture behind the titles away, or puts it back.
func (s *Store) SetPlain(ctx context.Context, plain bool) error {
	v := "0"
	if plain {
		v = "1"
	}
	_, err := s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", plainSetting, []byte(v))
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

// StandIn says whose day of a chore it is, when that is not who has it, or when someone else follows.
type StandIn struct {
	ChoreID, Day string
	// AssigneeID and Who are the chore's usual holder, as OpenTodo writes it.
	AssigneeID, Who string
	PersonID        string
	// Away says that the app gave the day away, because its holder is not there.
	Away bool
}

// StandIns lists them all, by chore.
func (s *Store) StandIns(ctx context.Context) (all map[string]StandIn, err error) {
	rows, err := s.db.QueryContext(ctx, "SELECT chore_id, day, assignee_id, who, person_id, away FROM stand_ins")
	if err != nil {
		return nil, err
	}
	defer func() { err = errors.Join(err, rows.Close()) }()
	all = map[string]StandIn{}
	for rows.Next() {
		var i StandIn
		if err := rows.Scan(&i.ChoreID, &i.Day, &i.AssigneeID, &i.Who, &i.PersonID, &i.Away); err != nil {
			return nil, err
		}
		all[i.ChoreID] = i
	}
	return all, rows.Err()
}

// SetStandIn writes one down, replacing the chore's earlier one.
func (s *Store) SetStandIn(ctx context.Context, i StandIn) error {
	_, err := s.db.ExecContext(ctx, "INSERT OR REPLACE INTO stand_ins (chore_id, day, assignee_id, who, person_id, away) VALUES (?, ?, ?, ?, ?, ?)",
		i.ChoreID, i.Day, i.AssigneeID, i.Who, i.PersonID, i.Away)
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

// CalendarsOf says whose the calendars are, by calendar.
func (s *Store) CalendarsOf(ctx context.Context) (all map[string]string, err error) {
	rows, err := s.db.QueryContext(ctx, "SELECT calendar_id, person_id FROM calendars")
	if err != nil {
		return nil, err
	}
	defer func() { err = errors.Join(err, rows.Close()) }()
	all = map[string]string{}
	for rows.Next() {
		var calendar, person string
		if err := rows.Scan(&calendar, &person); err != nil {
			return nil, err
		}
		all[calendar] = person
	}
	return all, rows.Err()
}

// SetCalendarOf writes whose a calendar is. With nil it is everyone's.
func (s *Store) SetCalendarOf(ctx context.Context, calendarID string, personID *string) error {
	if personID == nil {
		_, err := s.db.ExecContext(ctx, "DELETE FROM calendars WHERE calendar_id = ?", calendarID)
		return err
	}
	_, err := s.db.ExecContext(ctx, "INSERT OR REPLACE INTO calendars (calendar_id, person_id) VALUES (?, ?)", calendarID, *personID)
	return err
}

// PassCalendars gives the calendars of one person to another.
func (s *Store) PassCalendars(ctx context.Context, from, to string) error {
	_, err := s.db.ExecContext(ctx, "UPDATE calendars SET person_id = ? WHERE person_id = ?", to, from)
	return err
}

const membersSetting = "members"

// Members are the OpenTodo accounts that belong to the home, by id.
type Members struct {
	In []string
	// Reached are those who have the home's lists in OpenTodo, as far as this app gave them.
	Reached []string
}

// Members returns who was let into the home, or nil when nobody chose yet.
func (s *Store) Members(ctx context.Context) (*Members, error) {
	text, err := s.setting(ctx, membersSetting)
	if errors.Is(err, ErrNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var m Members
	return &m, json.Unmarshal(text, &m)
}

// SetMembers remembers who belongs to the home.
func (s *Store) SetMembers(ctx context.Context, m Members) error {
	text, err := json.Marshal(m)
	if err != nil {
		return err
	}
	_, err = s.db.ExecContext(ctx, "INSERT INTO settings VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", membersSetting, text)
	return err
}
