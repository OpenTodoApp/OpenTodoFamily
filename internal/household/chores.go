package household

import (
	"cmp"
	"context"
	"errors"
	"slices"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

func is(a, b *string) bool { return a == b || a != nil && b != nil && *a == *b }

func (c *Chore) whose() *string {
	if c.StandIn != nil {
		return c.StandIn.PersonID
	}
	return c.HolderID
}

// Take gives the open day of a chore that is anyone's to a person.
func (m *Home) Take(ctx context.Context, by Actor, choreID, personID string) (Undo, error) {
	if personID != by.ID && !by.Shared {
		return nil, errNotYours
	}
	return m.reassign(ctx, by, choreID, nil, &personID)
}

// GiveBack makes a person's open day of a chore anyone's.
func (m *Home) GiveBack(ctx context.Context, by Actor, choreID, personID string) (Undo, error) {
	if personID != by.ID && !by.Shared {
		return nil, errNotYours
	}
	return m.reassign(ctx, by, choreID, &personID, nil)
}

// reassign moves a chore's open day from one to another, and only that day when it repeats.
func (m *Home) reassign(ctx context.Context, by Actor, choreID string, from, to *string) (Undo, error) {
	defer m.locks.lock(choreID)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	c := v.chore(choreID)
	if c == nil {
		return nil, errMissing
	}
	if is(c.whose(), to) {
		return nothing, nil // asked twice
	}
	if !is(c.whose(), from) {
		return nil, errTaken
	}
	assigneeID, who, err := v.holding(to)
	if err != nil {
		return nil, err
	}
	if err := m.standIn(ctx, by, v, c, is(c.HolderID, to)); err != nil {
		return nil, err
	}
	if _, err := by.Caller.PatchTask(ctx, choreID, v.held(assigneeID, who)); err != nil {
		return nil, gone(err)
	}
	if is(c.HolderID, to) {
		if err := m.Store.EndStandIn(ctx, choreID); err != nil {
			return nil, err
		}
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.reassign(ctx, by, choreID, to, from)
		return err
	}, nil
}

func nothing(context.Context, Actor) error { return nil }

// standIn writes down who a repeating chore goes back to, before its holder is changed for one day. backToHolder says
// that the change itself is the way back.
func (m *Home) standIn(ctx context.Context, by Actor, v *view, c *Chore, backToHolder bool) error {
	if c.Repeat == nil || c.StandIn != nil || backToHolder {
		return nil
	}
	t := v.task(c.ID)
	return m.Store.SetStandIn(ctx, store.StandIn{ChoreID: c.ID, Day: c.Day, AssigneeID: t.AssigneeID, Who: text(*t, v.lists.Who), PersonID: by.ID})
}

// Tick finishes the day of a chore that the person saw. A nil personID means that nobody says who did it. Sent again, or
// by two people at once, it finishes that day only.
func (m *Home) Tick(ctx context.Context, by Actor, choreID, day string, personID *string) (Undo, error) {
	defer m.locks.lock(choreID)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	c := v.chore(choreID)
	if c == nil || c.Day != "" && c.Day != day {
		return nothing, nil // already done
	}
	before := *v.task(choreID)
	// OpenTodo writes down the owner of the token as who did it; anyone else is named.
	who := ""
	if personID == nil {
		who = Someone
	} else if p := v.person(*personID); p == nil {
		return nil, errMissing
	} else if p.ID != by.ID {
		who = p.Name
	}
	if who != text(before, v.lists.Who) {
		if err := m.standIn(ctx, by, v, c, false); err != nil {
			return nil, err
		}
	}
	change := map[string]any{"completed_at": m.Now().UnixMilli(), "fields": map[string]any{v.lists.Who: orNull(who)}}
	after, err := by.Caller.PatchTask(ctx, choreID, change)
	if errors.Is(err, opentodo.ErrUnreachable) {
		// The answer is lost, not always the change: look before saying that it failed, and never send it twice.
		late, cancel := context.WithTimeout(context.WithoutCancel(ctx), 10*time.Second)
		defer cancel()
		now, readErr := by.Caller.Task(late, choreID)
		if readErr != nil || now.CompletedAt == nil && dayOf(now) == dayOf(&before) {
			return nil, err
		}
		after, err = now, nil
	}
	if err != nil {
		return nil, gone(err)
	}
	if c.Repeat != nil {
		if err := m.restore(context.WithoutCancel(ctx), by.Caller, v.lists, choreID); err != nil {
			return nil, err
		}
	}
	return m.untick(c, &before, dayOf(after)), nil
}

func dayOf(t *opentodo.Task) string {
	if t.Due == nil {
		return ""
	}
	return t.Due.Date
}

// untick puts a finished day back. movedTo is the day the chore went to, if it repeats.
func (m *Home) untick(was *Chore, before *opentodo.Task, movedTo string) Undo {
	return func(ctx context.Context, by Actor) error {
		defer m.locks.lock(was.ID)()
		v, err := m.view(ctx, by)
		if err != nil {
			return err
		}
		now := v.task(was.ID)
		if now == nil || was.Repeat != nil && dayOf(now) != movedTo || was.Repeat == nil && now.CompletedAt == nil {
			return errTaken
		}
		back := map[string]any{"completed_at": nil}
		if was.Repeat != nil {
			for _, t := range v.src.chores { // the record of that day
				if t.SeriesID == was.ID && t.OccurrenceDate == was.Day && t.CompletedAt != nil {
					if err := by.Caller.DeleteTask(ctx, t.ID); err != nil {
						return gone(err)
					}
				}
			}
			back = map[string]any{"due": before.Due}
			if was.StandIn != nil {
				// Whoever had only this day has it again.
				if err := m.standIn(ctx, by, v, &Chore{ID: was.ID, Day: was.Day, Repeat: was.Repeat}, false); err != nil {
					return err
				}
			}
		}
		for k, value := range v.held(before.AssigneeID, text(*before, v.lists.Who)) {
			back[k] = value
		}
		_, err = by.Caller.PatchTask(ctx, was.ID, back)
		return gone(err)
	}
}

// restore puts a chore's usual holder back and forgets the stand-in. The caller holds the chore's lock.
func (m *Home) restore(ctx context.Context, c *opentodo.Caller, l Lists, choreID string) error {
	all, err := m.Store.StandIns(ctx)
	if err != nil {
		return err
	}
	in, ok := all[choreID]
	if !ok {
		return nil
	}
	_, err = c.PatchTask(ctx, choreID, map[string]any{"assignee_id": orNull(in.AssigneeID), "fields": map[string]any{l.Who: orNull(in.Who)}})
	if err != nil && !opentodo.IsStatus(err, 404) {
		return err
	}
	return m.Store.EndStandIn(ctx, choreID)
}

// RestoreHolders ends the stand-ins whose day is over, as when a chore was finished in OpenTodo. It does not need anyone
// to have the app open.
func (m *Home) RestoreHolders(ctx context.Context, open *opentodo.Client) error {
	all, err := m.Store.StandIns(ctx)
	if err != nil || len(all) == 0 {
		return err
	}
	people, err := m.Store.Tokens(ctx, m.Now())
	if err != nil {
		return err
	}
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil {
		return err
	}
	var errs []error
	for _, in := range all {
		// Whoever made the change, or else anyone who is signed in.
		i := max(0, slices.IndexFunc(people, func(p store.Person) bool { return p.ID == in.PersonID }))
		if len(people) == 0 {
			return nil
		}
		errs = append(errs, m.restoreIfOver(ctx, open.WithToken(people[i].Token), lists, in))
	}
	return errors.Join(errs...)
}

// RestoreAll puts every usual holder back now, before the home is disconnected and nobody remembers them.
func (m *Home) RestoreAll(ctx context.Context, by Actor) error {
	all, err := m.Store.StandIns(ctx)
	if err != nil {
		return err
	}
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil {
		return err
	}
	var errs []error
	for id := range all {
		unlock := m.locks.lock(id)
		err := m.restore(ctx, by.Caller, lists, id)
		unlock()
		if errors.Is(err, opentodo.ErrUnreachable) {
			return err // the others would wait in vain too
		}
		errs = append(errs, err)
	}
	return errors.Join(errs...)
}

func (m *Home) restoreIfOver(ctx context.Context, c *opentodo.Caller, l Lists, in store.StandIn) error {
	defer m.locks.lock(in.ChoreID)()
	t, err := c.Task(ctx, in.ChoreID)
	switch {
	case opentodo.IsStatus(err, 404):
		return m.Store.EndStandIn(ctx, in.ChoreID)
	case err != nil:
		return err
	case t.DeletedAt == nil && t.CompletedAt == nil && dayOf(t) == in.Day:
		return nil // still that day
	}
	return m.restore(ctx, c, l, in.ChoreID)
}

// ChoreInput is what a person says about a chore. Without a holder it is anyone's.
type ChoreInput struct {
	Title     string  `json:"title"`
	Day       string  `json:"day"`
	HolderID  *string `json:"holderId"`
	AreaID    string  `json:"areaId"`
	Repeat    *Repeat `json:"repeat"`
	DoneMeans string  `json:"doneMeans"`
}

func (v *view) properties(in ChoreInput) (map[string]any, error) {
	title := strings.TrimSpace(in.Title)
	if title == "" {
		return nil, errEmpty
	}
	if in.AreaID != "" && v.area(in.AreaID) == nil {
		return nil, errMissing
	}
	assigneeID, who, err := v.holding(in.HolderID)
	if err != nil {
		return nil, err
	}
	p := v.held(assigneeID, who)
	p["title"], p["description"], p["section_id"], p["due"] = title, strings.TrimSpace(in.DoneMeans), orNull(in.AreaID), nil
	p["recurrence"] = orNull(in.Repeat.rule())
	if in.Day != "" {
		if _, err := time.Parse(time.DateOnly, in.Day); err != nil {
			return nil, errMissing
		}
		p["due"] = opentodo.Due{Date: in.Day}
	}
	return p, nil
}

// AddChore adds a chore. key makes sending it again harmless.
func (m *Home) AddChore(ctx context.Context, by Actor, key string, in ChoreInput) (Undo, error) {
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	p, err := v.properties(in)
	if err != nil {
		return nil, err
	}
	p["project_id"] = v.lists.Chores
	made, err := by.Caller.CreateTask(opentodo.WithKey(ctx, key), p)
	if err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error { return gone(by.Caller.DeleteTask(ctx, made.ID)) }, nil
}

// ChangeChore replaces what a chore says. Its open day goes to the new holder too.
func (m *Home) ChangeChore(ctx context.Context, by Actor, choreID string, in ChoreInput) (Undo, error) {
	defer m.locks.lock(choreID)()
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	c, before := v.chore(choreID), v.task(choreID)
	if c == nil {
		return nil, errMissing
	}
	p, err := v.properties(in)
	if err != nil {
		return nil, err
	}
	if before.Due != nil && before.Due.Date == in.Day {
		delete(p, "due") // keeps a time that was set in OpenTodo
	}
	if c.Repeat != nil && in.Repeat != nil && c.Repeat.rule() == in.Repeat.rule() {
		delete(p, "recurrence") // keeps OpenTodo's own words
	}
	if c.StandIn != nil && is(c.HolderID, in.HolderID) && c.Day == in.Day {
		delete(p, "assignee_id") // the holder is not what changed, so today's stand-in stays
		delete(p, "fields")
	} else if err := m.Store.EndStandIn(ctx, choreID); err != nil {
		return nil, err
	}
	if _, err := by.Caller.PatchTask(ctx, choreID, p); err != nil {
		return nil, gone(err)
	}
	was := ChoreInput{Title: c.Title, Day: c.Day, HolderID: c.HolderID, AreaID: c.AreaID, Repeat: c.Repeat, DoneMeans: c.DoneMeans}
	return func(ctx context.Context, by Actor) error {
		_, err := m.ChangeChore(ctx, by, choreID, was)
		return err
	}, nil
}

// RemoveChore moves a chore to OpenTodo's trash.
func (m *Home) RemoveChore(ctx context.Context, by Actor, choreID string) (Undo, error) {
	defer m.locks.lock(choreID)()
	v, err := m.allowed(ctx, by, mayChores)
	if err != nil {
		return nil, err
	}
	if v.chore(choreID) == nil {
		return nil, errMissing
	}
	if err := by.Caller.DeleteTask(ctx, choreID); err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error {
		_, err := by.Caller.PatchTask(ctx, choreID, map[string]any{"deleted_at": nil})
		return gone(err)
	}, nil
}

// areaChores are the open chores of an area, in a stable order.
func (v *view) areaChores(areaID string) []Chore {
	var list []Chore
	for _, c := range v.Chores {
		if c.AreaID == areaID {
			list = append(list, c)
		}
	}
	slices.SortFunc(list, func(a, b Chore) int { return cmp.Compare(a.ID, b.ID) })
	return list
}
