package household

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"slices"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Room is an area to add, with what is done there.
type Room struct {
	Name string `json:"name"`
	// HolderIDs are who looks after it and does its chores, in turns when there are several.
	HolderIDs []string    `json:"holderIds"`
	Chores    []RoomChore `json:"chores"`
}

// RoomChore is a chore of a Room. Whose it is, the room says.
type RoomChore struct {
	Title  string  `json:"title"`
	Day    string  `json:"day"`
	Repeat *Repeat `json:"repeat"`
}

// More than any home has, and few enough to be written while somebody waits.
const mostRooms, mostRoomChores = 30, 150

func sameOnes(a, b []string) bool {
	return len(a) == len(b) && !slices.ContainsFunc(a, func(id string) bool { return !slices.Contains(b, id) })
}

// goesWith says whether a chore's person is exactly who looks after its area.
func (c *Chore) goesWith(holders []string) bool {
	switch {
	case len(holders) == 1:
		return c.Turns == nil && is(c.HolderID, &holders[0])
	case len(holders) > 1 && c.Repeat != nil:
		return sameOnes(c.Turns, holders)
	}
	return c.Turns == nil && c.HolderID == nil
}

// giveTo gives a chore to who looks after its area. In turns, whoever has it now keeps it if they still are one.
func (in *ChoreInput) giveTo(holders []string) {
	was := in.HolderID
	in.HolderID, in.Turns = nil, nil
	switch {
	case len(holders) == 1:
		in.HolderID = &holders[0]
	case len(holders) > 1 && in.Repeat != nil:
		in.Turns, in.HolderID = holders, &holders[0]
		if was != nil && slices.Contains(holders, *was) {
			in.HolderID = was
		}
	}
}

func (v *view) following(areaID string, holders []string) []Chore {
	return slices.DeleteFunc(v.areaChores(areaID), func(c Chore) bool { return !c.goesWith(holders) })
}

// follow gives chores to who looks after their area now; to says who that is, from a chore's turns. undo takes back what
// was done before. A chore that somebody changed meanwhile is left alone.
func (m *Home) follow(ctx context.Context, by Actor, undo Undo, chores []Chore, to func(turns []string) []string) (Undo, error) {
	undos := []Undo{undo}
	for _, c := range chores {
		back, err := m.changeChore(ctx, by, c.ID, func(_ *view, now *Chore) (ChoreInput, error) {
			in := now.input()
			if !is(now.HolderID, c.HolderID) || !slices.Equal(now.Turns, c.Turns) {
				return in, errTaken
			}
			in.giveTo(to(now.Turns))
			return in, nil
		})
		if errors.Is(err, errTaken) || errors.Is(err, errMissing) {
			continue
		}
		if err != nil {
			return nil, err
		}
		undos = append(undos, back)
	}
	return allBack(undos), nil
}

// allBack undoes the last first.
func allBack(undos []Undo) Undo {
	return func(ctx context.Context, by Actor) error {
		var errs []error
		for _, undo := range slices.Backward(undos) {
			errs = append(errs, undo(ctx, by))
		}
		return errors.Join(errs...)
	}
}

// AddRooms adds areas with their chores, all or nothing. One that is there already gets the chores.
func (m *Home) AddRooms(ctx context.Context, by Actor, key string, rooms []Room) (Undo, error) {
	if by.Shared {
		return nil, errNotYours
	}
	undos, err := m.addRooms(ctx, by, key, rooms)
	if err == nil {
		err = m.settleAll(ctx, by)
	}
	switch {
	case errors.Is(err, opentodo.ErrUnreachable):
		return nil, err // sent again, it goes on from here: every part has its own key
	case err != nil:
		// Half a plan is worse than none.
		return nil, cmp.Or(allBack(undos)(ctx, by), err)
	}
	return allBack(undos), nil
}

func (m *Home) addRooms(ctx context.Context, by Actor, key string, rooms []Room) (undos []Undo, err error) {
	defer m.locks.lock(areasLock)()
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	chores := 0
	for i := range rooms {
		r := &rooms[i]
		if r.Name, err = checkName(r.Name); err != nil {
			return nil, err
		}
		if slices.ContainsFunc(rooms[:i], func(o Room) bool { return same(o.Name, r.Name) }) {
			return nil, errNameTaken
		}
		if slices.ContainsFunc(r.HolderIDs, func(id string) bool { return v.person(id) == nil }) {
			return nil, errMissing
		}
		chores += len(r.Chores)
	}
	if len(rooms) == 0 || len(rooms) > mostRooms || chores > mostRoomChores {
		return nil, errMissing
	}
	for i, r := range rooms {
		if err := m.addRoom(ctx, by, v, fmt.Sprintf("%s-%d", key, i), r, &undos); err != nil {
			return undos, err
		}
	}
	return undos, nil
}

func (m *Home) addRoom(ctx context.Context, by Actor, v *view, key string, r Room, undos *[]Undo) error {
	i := slices.IndexFunc(v.Areas, func(a Area) bool { return same(a.Name, r.Name) })
	if i < 0 {
		position := 1.0
		for _, a := range v.Areas {
			position = max(position, a.position+1)
		}
		section, err := by.Caller.CreateSection(opentodo.WithKey(ctx, key), opentodo.Section{ProjectID: v.lists.Chores, Name: r.Name, Position: position})
		if err != nil {
			return gone(err)
		}
		*undos = append(*undos, func(ctx context.Context, by Actor) error {
			_, err := m.RemoveArea(ctx, by, section.ID, false)
			return err
		})
		v.Areas = append(v.Areas, Area{ID: section.ID, Name: r.Name, HolderIDs: r.HolderIDs, position: position})
		i = len(v.Areas) - 1
		if err := m.writeArea(ctx, by, v, &v.Areas[i]); err != nil {
			return err
		}
	} else if a := &v.Areas[i]; !sameOnes(a.HolderIDs, r.HolderIDs) {
		was := a.HolderIDs
		a.HolderIDs = r.HolderIDs
		if a.Passing != nil && !slices.Contains(a.HolderIDs, a.Passing.From) {
			a.Passing = nil
		}
		if err := m.writeArea(ctx, by, v, a); err != nil {
			return err
		}
		id := a.ID
		*undos = append(*undos, func(ctx context.Context, by Actor) error {
			_, err := m.onArea(ctx, by, id, func(_ *view, a *Area) error { a.HolderIDs = was; return nil })
			return err
		})
	}
	for n, c := range r.Chores {
		in := ChoreInput{Title: c.Title, Day: c.Day, AreaID: v.Areas[i].ID, Repeat: c.Repeat}
		in.giveTo(r.HolderIDs)
		p, err := m.properties(ctx, by, v, &in)
		if err != nil {
			return err
		}
		p["project_id"] = v.lists.Chores
		made, err := by.Caller.CreateTask(opentodo.WithKey(ctx, fmt.Sprintf("%s-%d", key, n)), p)
		if err != nil {
			return gone(err)
		}
		*undos = append(*undos, func(ctx context.Context, by Actor) error {
			if err := by.Caller.DeleteTask(ctx, made.ID); err != nil && !opentodo.IsStatus(err, 404) {
				return err
			}
			return nil
		})
	}
	return nil
}
