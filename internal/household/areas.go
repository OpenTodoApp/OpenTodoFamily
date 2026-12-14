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
	}
	p := map[string]any{
		"title": a.Name, "description": a.Includes,
		"fields": map[string]any{v.lists.Who: orNull(v.names(a.HolderIDs)), v.lists.Asked: orNull(asked)},
	}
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
	was.HolderIDs = slices.Clone(a.HolderIDs)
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

// AddArea adds an area that nobody holds yet.
func (m *Home) AddArea(ctx context.Context, by Actor, key, name, includes string) (Undo, error) {
	defer m.locks.lock(areasLock)()
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	if name, err = checkName(name); err != nil {
		return nil, err
	}
	if slices.ContainsFunc(v.Areas, func(a Area) bool { return same(a.Name, name) }) {
		return nil, errNameTaken
	}
	position := 1.0
	for _, a := range v.Areas {
		position = max(position, a.position+1)
	}
	section, err := by.Caller.CreateSection(opentodo.WithKey(ctx, key), opentodo.Section{ProjectID: v.lists.Chores, Name: name, Position: position})
	if err != nil {
		return nil, gone(err)
	}
	a := Area{ID: section.ID, Name: name, Includes: strings.TrimSpace(includes)}
	if err := m.writeArea(ctx, by, v, &a); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.RemoveArea(ctx, by, a.ID)
		return err
	}, nil
}

// ChangeArea renames an area and says what it includes.
func (m *Home) ChangeArea(ctx context.Context, by Actor, areaID, name, includes string) (Undo, error) {
	name, err := checkName(name)
	if err != nil {
		return nil, err
	}
	rename := func(ctx context.Context, by Actor, to string) error {
		_, err := by.Caller.PatchSection(ctx, areaID, map[string]any{"name": to})
		return gone(err)
	}
	old := ""
	undo, err := m.onArea(ctx, by, areaID, func(v *view, a *Area) error {
		if !v.may(by, mayChores) {
			return errNotYours
		}
		if slices.ContainsFunc(v.Areas, func(o Area) bool { return o.ID != areaID && same(o.Name, name) }) {
			return errNameTaken
		}
		old, a.Name, a.Includes = a.Name, name, strings.TrimSpace(includes)
		if old == name {
			return nil
		}
		return rename(ctx, by, name)
	})
	if err != nil || old == name {
		return undo, err
	}
	return func(ctx context.Context, by Actor) error {
		return errors.Join(rename(ctx, by, old), undo(ctx, by))
	}, nil
}

// RemoveArea removes an area. Its chores stay, in no area.
func (m *Home) RemoveArea(ctx context.Context, by Actor, areaID string) (Undo, error) {
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	a := v.area(areaID)
	if a == nil {
		return nil, errMissing
	}
	for _, c := range v.areaChores(areaID) {
		if _, err := by.Caller.PatchTask(ctx, c.ID, map[string]any{"section_id": nil}); err != nil {
			return nil, gone(err)
		}
	}
	if a.entry != "" {
		if err := by.Caller.DeleteTask(ctx, a.entry); err != nil && !opentodo.IsStatus(err, 404) {
			return nil, err
		}
	}
	return nothing, gone(by.Caller.DeleteSection(ctx, areaID))
}

// Hold makes a person one of an area's holders, or no longer one.
func (m *Home) Hold(ctx context.Context, by Actor, areaID, personID string, holds bool) (Undo, error) {
	if by.Shared {
		return nil, errNotYours
	}
	return m.onArea(ctx, by, areaID, func(v *view, a *Area) error {
		if v.person(personID) == nil {
			return errMissing
		}
		if personID != by.ID && !v.may(by, mayChores) {
			return errNotYours
		}
		a.HolderIDs = slices.DeleteFunc(a.HolderIDs, func(id string) bool { return id == personID })
		if holds {
			a.HolderIDs = append(a.HolderIDs, personID)
		} else if a.Passing != nil && a.Passing.From == personID {
			a.Passing = nil
		}
		return nil
	})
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
		a.Passing = &Passing{by.ID, to}
		return nil
	})
	if err == nil {
		m.tell(News{Asked, areaID, Passing{by.ID, to}})
	}
	return undo, err
}

// TakeBack withdraws what Pass asked.
func (m *Home) TakeBack(ctx context.Context, by Actor, areaID string) (Undo, error) {
	return m.onArea(ctx, by, areaID, func(_ *view, a *Area) error {
		if a.Passing == nil || a.Passing.From != by.ID || by.Shared {
			return errNotYours
		}
		a.Passing = nil
		return nil
	})
}

// Answer accepts an area, with its open chores, or declines it. personID is who answers.
func (m *Home) Answer(ctx context.Context, by Actor, areaID, personID string, accepts bool) (Undo, error) {
	if personID != by.ID && !by.Shared {
		// Someone without an account answers on the shared screen, or through whoever helps them.
		return nil, errNotYours
	}
	var moved []Chore
	from := ""
	undoArea, err := m.onArea(ctx, by, areaID, func(v *view, a *Area) error {
		if a.Passing == nil || a.Passing.To != personID {
			return errTaken
		}
		from = a.Passing.From
		a.Passing = nil
		if !accepts {
			return nil
		}
		a.HolderIDs = slices.DeleteFunc(a.HolderIDs, func(id string) bool { return id == personID })
		a.HolderIDs[slices.Index(a.HolderIDs, from)] = personID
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
	m.tell(News{Answered, areaID, Passing{from, personID}})
	if err := m.handOver(ctx, by, moved, &from, &personID); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		return errors.Join(undoArea(ctx, by), m.handOver(ctx, by, moved, &personID, &from))
	}, nil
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
