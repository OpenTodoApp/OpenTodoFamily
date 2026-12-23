package household

import (
	"context"
	"errors"
	"slices"
	"strings"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

const areasLock = "areas"

// writeArea writes who holds an area, what it includes and who was asked to take it.
func (m *Home) writeArea(ctx context.Context, by Actor, v *view, a *Area) error {
	asked := ""
	if a.Passing != nil {
		from, to := v.person(a.Passing.From), v.person(a.Passing.To)
		if from == nil || to == nil {
			return errMissing
		}
		asked = from.Name + Arrow + to.Name
		if a.Passing.Offered {
			asked = from.Name + Offer + to.Name
		}
	}
	fields := map[string]any{v.lists.Who: orNull(v.names(a.HolderIDs)), v.lists.Asked: orNull(asked)}
	if a.Weekly != nil {
		if err := m.field(ctx, by, v, &v.lists.Turns, v.lists.Chores, say(v.lists.Lang).turns); err != nil {
			return err
		}
	}
	if v.lists.Turns != "" {
		fields[v.lists.Turns] = orNull(v.names(a.Weekly))
	}
	if v.Homes != nil && a.Home != "" {
		if err := m.field(ctx, by, v, &v.lists.Home, v.lists.Chores, say(v.lists.Lang).home); err != nil {
			return err
		}
	}
	if v.Homes != nil && v.lists.Home != "" { // with one home, what is there stays for when there are two again
		fields[v.lists.Home] = orNull(v.Homes.name(a.Home))
	}
	p := map[string]any{"title": a.Name, "description": a.Includes, "fields": fields}
	if a.entry != "" {
		_, err := by.Caller.PatchTask(ctx, a.entry, p)
		return gone(err)
	}
	p["project_id"], p["section_id"] = v.lists.Chores, v.lists.Holders
	made, err := by.Caller.CreateTask(ctx, p)
	if err == nil {
		a.entry = made.ID
	}
	return gone(err)
}

// onArea reads an area, lets change alter it, and writes it. Undo writes it as it was.
func (m *Home) onArea(ctx context.Context, by Actor, areaID string, change func(v *view, a *Area) error) (Undo, error) {
	defer m.locks.lock(areasLock)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	a := v.area(areaID)
	if a == nil {
		return nil, errMissing
	}
	was := *a
	was.HolderIDs, was.Weekly = slices.Clone(a.HolderIDs), slices.Clone(a.Weekly)
	if err := change(v, a); err != nil {
		return nil, err
	}
	if err := m.writeArea(ctx, by, v, a); err != nil {
		return nil, err
	}
	was.entry = a.entry
	return func(ctx context.Context, by Actor) error {
		defer m.locks.lock(areasLock)()
		v, err := m.view(ctx, by)
		if err != nil {
			return err
		}
		if v.area(areaID) == nil {
			return errMissing
		}
		return m.writeArea(ctx, by, v, &was)
	}, nil
}

// ChangeArea renames an area, says what it includes and, unless home is nil, in which of two homes it is.
func (m *Home) ChangeArea(ctx context.Context, by Actor, areaID, name, includes string, home *string) (Undo, error) {
	name, err := checkName(name)
	if err != nil {
		return nil, err
	}
	rename := func(ctx context.Context, by Actor, to string) error {
		_, err := by.Caller.PatchSection(ctx, areaID, map[string]any{"name": to})
		return gone(err)
	}
	moved := false
	old := ""
	undo, err := m.onArea(ctx, by, areaID, func(v *view, a *Area) error {
		if !v.may(by, mayChores) {
			return errNotYours
		}
		if slices.ContainsFunc(v.Areas, func(o Area) bool { return o.ID != areaID && same(o.Name, name) }) {
			return errNameTaken
		}
		old, a.Name, a.Includes = a.Name, name, strings.TrimSpace(includes)
		if home != nil && *home != a.Home {
			if v.Homes == nil || *home != "" && !isHome(*home) {
				return errMissing
			}
			moved, a.Home = true, *home
		}
		if old == name {
			return nil
		}
		return rename(ctx, by, name)
	})
	if err != nil {
		return undo, err
	}
	if moved {
		if err := m.settleSoon(ctx, by); err != nil {
			return nil, err
		}
		write := undo
		undo = func(ctx context.Context, by Actor) error { return errors.Join(write(ctx, by), m.settleSoon(ctx, by)) }
	}
	if old == name {
		return undo, nil
	}
	return func(ctx context.Context, by Actor) error {
		return errors.Join(rename(ctx, by, old), undo(ctx, by))
	}, nil
}

// RemoveArea removes an area. Its chores go too, or stay in no area.
func (m *Home) RemoveArea(ctx context.Context, by Actor, areaID string, withChores bool) (Undo, error) {
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	a := v.area(areaID)
	if a == nil {
		return nil, errMissing
	}
	for _, c := range v.areaChores(areaID) {
		if withChores {
			err = by.Caller.DeleteTask(ctx, c.ID)
		} else {
			_, err = by.Caller.PatchTask(ctx, c.ID, map[string]any{"section_id": nil})
		}
		if err != nil && !opentodo.IsStatus(err, 404) {
			return nil, err
		}
	}
	if a.entry != "" {
		if err := by.Caller.DeleteTask(ctx, a.entry); err != nil && !opentodo.IsStatus(err, 404) {
			return nil, err
		}
	}
	return nothing, gone(by.Caller.DeleteSection(ctx, areaID))
}

// Hold makes a person one of an area's holders, or no longer one. The chores that go with the area follow.
func (m *Home) Hold(ctx context.Context, by Actor, areaID, personID string, holds bool) (Undo, error) {
	if by.Shared {
		return nil, errNotYours
	}
	var following []Chore
	var now []string
	undo, err := m.onArea(ctx, by, areaID, func(v *view, a *Area) error {
		if v.person(personID) == nil {
			return errMissing
		}
		if personID != by.ID && !v.may(by, mayChores) {
			return errNotYours
		}
		was := slices.Clone(a.HolderIDs)
		if !holds && a.Passing != nil && a.Passing.From == personID {
			a.Passing = nil
		}
		if a.Weekly != nil { // in a room in turns, it is the turns they join or leave
			joinWeekly(a, personID, holds, m.today())
		} else if a.HolderIDs = slices.DeleteFunc(a.HolderIDs, func(id string) bool { return id == personID }); holds {
			a.HolderIDs = append(a.HolderIDs, personID)
		}
		following, now = v.following(areaID, was), a.HolderIDs
		return nil
	})
	if err != nil {
		return nil, err
	}
	return m.follow(ctx, by, undo, following, func([]string) []string { return now })
}

// Pass asks someone to take an area. Nothing moves until they accept.
func (m *Home) Pass(ctx context.Context, by Actor, areaID, to string) (Undo, error) {
	if by.Shared {
		return nil, errNotYours
	}
	undo, err := m.onArea(ctx, by, areaID, func(v *view, a *Area) error {
		if !slices.Contains(a.HolderIDs, by.ID) {
			return errNotYours
		}
		if v.person(to) == nil || slices.Contains(a.HolderIDs, to) {
			return errMissing
		}
		a.Passing = &Passing{From: by.ID, To: to}
		return nil
	})
	if err == nil {
		m.tell(News{Asked, areaID, Passing{From: by.ID, To: to}})
	}
	return undo, err
}

// OfferToTake asks whoever holds an area alone to give it to the person asking. Nothing moves until they accept.
func (m *Home) OfferToTake(ctx context.Context, by Actor, areaID string) (Undo, error) {
	if by.Shared {
		return nil, errNotYours
	}
	var p Passing
	undo, err := m.onArea(ctx, by, areaID, func(_ *view, a *Area) error {
		if len(a.HolderIDs) != 1 || a.HolderIDs[0] == by.ID || a.Passing != nil {
			return errTaken
		}
		p = Passing{From: a.HolderIDs[0], To: by.ID, Offered: true}
		a.Passing = &p
		return nil
	})
	if err == nil {
		m.tell(News{Asked, areaID, p})
	}
	return undo, err
}

// TakeBack withdraws what Pass asked.
func (m *Home) TakeBack(ctx context.Context, by Actor, areaID string) (Undo, error) {
	return m.onArea(ctx, by, areaID, func(_ *view, a *Area) error {
		if a.Passing == nil || by.Shared || (a.Passing.Offered && a.Passing.To != by.ID) || (!a.Passing.Offered && a.Passing.From != by.ID) {
			return errNotYours
		}
		a.Passing = nil
		return nil
	})
}

// Answer accepts an area, with its open chores, or declines it. personID is who answers: the one asked to take it, or
// whoever holds it when someone offered to take it.
func (m *Home) Answer(ctx context.Context, by Actor, areaID, personID string, accepts bool) (Undo, error) {
	if personID != by.ID && !by.Shared {
		// Someone without an account answers on the shared screen, or through whoever helps them.
		return nil, errNotYours
	}
	var moved, inTurns []Chore
	from, to, offered := "", personID, false
	undoArea, err := m.onArea(ctx, by, areaID, func(v *view, a *Area) error {
		if a.Passing == nil || (a.Passing.Offered && a.Passing.From != personID) || (!a.Passing.Offered && a.Passing.To != personID) {
			return errTaken
		}
		from, to, offered = a.Passing.From, a.Passing.To, a.Passing.Offered
		a.Passing = nil
		if !accepts {
			return nil
		}
		for _, c := range v.following(areaID, a.HolderIDs) {
			if c.Turns != nil {
				inTurns = append(inTurns, c)
			}
		}
		a.HolderIDs = slices.DeleteFunc(a.HolderIDs, func(id string) bool { return id == to })
		a.HolderIDs[slices.Index(a.HolderIDs, from)] = to
		if a.Weekly != nil {
			tookWeekly(a, from, to, m.today())
		}
		for _, c := range v.areaChores(areaID) {
			if is(c.HolderID, &from) && c.Turns == nil {
				moved = append(moved, c)
			}
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	m.tell(News{Answered, areaID, Passing{From: from, To: to, Offered: offered}})
	if err := m.handOver(ctx, by, moved, &from, &to); err != nil {
		return nil, err
	}
	undo := func(ctx context.Context, by Actor) error {
		return errors.Join(undoArea(ctx, by), m.handOver(ctx, by, moved, &to, &from))
	}
	return m.follow(ctx, by, undo, inTurns, func(turns []string) []string {
		turns = slices.DeleteFunc(slices.Clone(turns), func(id string) bool { return id == to })
		if i := slices.Index(turns, from); i >= 0 {
			turns[i] = to
		}
		return turns
	})
}

// handOver changes the holder of chores for good, where it is still from.
func (m *Home) handOver(ctx context.Context, by Actor, chores []Chore, from, to *string) error {
	for _, c := range chores {
		err := func() error {
			defer m.locks.lock(c.ID)()
			v, err := m.view(ctx, by)
			if err != nil {
				return err
			}
			now := v.chore(c.ID)
			if now == nil || !is(now.HolderID, from) {
				return nil
			}
			assigneeID, who, err := v.holding(to)
			if err != nil {
				return err
			}
			if now.StandIn != nil && !is(now.StandIn.PersonID, from) { // someone else has today: only what follows changes
				in := v.src.standIns[c.ID]
				in.AssigneeID, in.Who = assigneeID, who
				return m.Store.SetStandIn(ctx, in)
			}
			if err := m.Store.EndStandIn(ctx, c.ID); err != nil {
				return err
			}
			_, err = by.Caller.PatchTask(ctx, c.ID, v.held(assigneeID, who))
			return gone(err)
		}()
		if err != nil {
			return err
		}
	}
	return nil
}
