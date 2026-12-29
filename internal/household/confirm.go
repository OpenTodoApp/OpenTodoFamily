package household

import (
	"context"
	"errors"
	"slices"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Waiting is a day of a chore that is done, and whose stars wait for someone's yes (OpenSpec change stars-wait-for-a-yes).
// In OpenTodo it has a word in the field "To confirm".
type Waiting struct {
	ID       string `json:"id"`
	ChoreID  string `json:"choreId"`
	Title    string `json:"title"`
	Day      string `json:"day"`
	PersonID string `json:"personId"`
	At       int64  `json:"at"`
	Stars    int    `json:"stars"`
}

// waitFor are the people whose stars wait, without those who left.
func (m *Home) waitFor(ctx context.Context, h *Household) ([]string, error) {
	ids, err := m.Store.StarsWaitFor(ctx)
	return slices.DeleteFunc(ids, func(id string) bool { return h.person(id) == nil }), err
}

// saysYes tells whether someone may say yes to the stars of others: on their own device, allowed to change chores, and
// not one of those whose stars wait.
func (v *view) saysYes(by Actor) bool {
	return !by.Shared && by.Helper == "" && v.may(by, mayChores) && !slices.Contains(v.Stars.WaitFor, by.ID)
}

// mustWait tells whether the stars of a chore that is ticked for someone wait. Ticked by whoever says yes, it is one.
func (v *view) mustWait(by Actor, personID *string) bool {
	return v.Stars != nil && personID != nil && slices.Contains(v.Stars.WaitFor, *personID) && !v.saysYes(by)
}

// mark writes on a chore, or on a day of it, whether its stars wait.
func (v *view) mark(ctx context.Context, by Actor, id string, waits bool) error {
	word := any(nil)
	if waits {
		word = say(v.lists.Lang).yes
	}
	_, err := by.Caller.PatchTask(ctx, id, map[string]any{"fields": map[string]any{v.lists.Confirm: word}})
	return gone(err)
}

// SetStarsWait says whose stars wait for a yes. Whoever is no longer among them gets those that waited.
func (m *Home) SetStarsWait(ctx context.Context, by Actor, people []string) (Undo, error) {
	defer m.locks.lock("stars")()
	v, err := m.allowed(ctx, by, mayPeople)
	if err != nil {
		return nil, err
	}
	switch {
	case v.Stars == nil:
		return nil, errMissing
	case by.Shared || slices.Contains(v.Stars.WaitFor, by.ID):
		return nil, errNotYours
	}
	next := []string{}
	for _, id := range people {
		if v.person(id) == nil {
			return nil, errMissing
		}
		if !slices.Contains(next, id) {
			next = append(next, id)
		}
	}
	// Someone has to be left who can say yes: whoever decides this.
	if len(next) > 0 && (slices.Contains(next, by.ID) || !v.may(by, mayChores)) {
		return nil, errNotYours
	}
	if len(next) > 0 {
		if err := m.field(ctx, by, v, &v.lists.Confirm, v.lists.Chores, say(v.lists.Lang).confirm); err != nil {
			return nil, err
		}
	}
	was := v.Stars.WaitFor
	if err := m.Store.SetStarsWaitFor(ctx, next); err != nil {
		return nil, err
	}
	var errs []error
	freed := []string{}
	for _, w := range v.Stars.Waiting {
		if !slices.Contains(next, w.PersonID) {
			if err := v.mark(ctx, by, w.ID, false); err != nil {
				errs = append(errs, err)
			} else {
				freed = append(freed, w.ID)
			}
		}
	}
	if err := errors.Join(errs...); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		errs := []error{m.Store.SetStarsWaitFor(ctx, was)}
		for _, id := range freed {
			errs = append(errs, v.mark(ctx, by, id, true))
		}
		return errors.Join(errs...)
	}, nil
}

// Confirm says yes to days of chores that wait: their stars count. One that someone else answered meanwhile stays as it is.
func (m *Home) Confirm(ctx context.Context, by Actor, ids []string) (Undo, error) {
	defer m.locks.lock("stars")()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	if v.Stars == nil {
		return nil, errMissing
	}
	if !v.saysYes(by) {
		return nil, errNotYours
	}
	said := []string{}
	for _, w := range v.Stars.Waiting {
		if !slices.Contains(ids, w.ID) {
			continue
		}
		if err := v.mark(ctx, by, w.ID, false); err != nil {
			return nil, err
		}
		said = append(said, w.ID)
	}
	return func(ctx context.Context, by Actor) error {
		var errs []error
		for _, id := range said {
			errs = append(errs, v.mark(ctx, by, id, true))
		}
		return errors.Join(errs...)
	}, nil
}

// NotYet answers a day of a chore that waits with "not yet": it is to do again, for the same person. When the chore was
// done again since, or is gone, only that day goes.
func (m *Home) NotYet(ctx context.Context, by Actor, id string) (Undo, error) {
	defer m.locks.lock("stars")()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	if v.Stars == nil {
		return nil, errMissing
	}
	if !v.saysYes(by) {
		return nil, errNotYours
	}
	i := slices.IndexFunc(v.Stars.Waiting, func(w Waiting) bool { return w.ID == id })
	if i < 0 {
		return nil, errMissing
	}
	w := v.Stars.Waiting[i]
	defer m.locks.lock(w.ChoreID)()
	assigneeID, who, err := v.holding(&w.PersonID)
	if err != nil {
		return nil, err
	}
	done := *v.task(id)
	if w.ID == w.ChoreID { // it does not repeat
		open := v.held(assigneeID, who)
		open["completed_at"] = nil
		open["fields"].(map[string]any)[v.lists.Confirm] = nil
		if _, err := by.Caller.PatchTask(ctx, id, open); err != nil {
			return nil, gone(err)
		}
		return func(ctx context.Context, by Actor) error {
			back := v.held(done.AssigneeID, text(done, v.lists.Who))
			back["completed_at"] = w.At
			back["fields"].(map[string]any)[v.lists.Confirm] = text(done, v.lists.Confirm)
			_, err := by.Caller.PatchTask(ctx, id, back)
			return gone(err)
		}, nil
	}
	if err := by.Caller.DeleteTask(ctx, id); err != nil {
		return nil, gone(err)
	}
	again := func(ctx context.Context, by Actor) error {
		_, err := by.Caller.PatchTask(ctx, id, map[string]any{"deleted_at": nil})
		return gone(err)
	}
	c := v.chore(w.ChoreID)
	if c == nil || c.MissedOver && w.Day < m.today() || slices.ContainsFunc(v.src.chores, func(t opentodo.Task) bool {
		return t.SeriesID == w.ChoreID && t.CompletedAt != nil && t.DeletedAt == nil && t.OccurrenceDate > w.Day
	}) {
		return again, nil
	}
	reopened, err := m.reopen(ctx, by, v, c, w, assigneeID, who)
	if err != nil {
		return nil, errors.Join(err, again(ctx, by))
	}
	return func(ctx context.Context, by Actor) error {
		return errors.Join(reopened(ctx, by), again(ctx, by))
	}, nil
}

// reopen makes a repeating chore open again on a day, for one person, and only on that day when it is not usually theirs.
// The caller holds the chore's lock.
func (m *Home) reopen(ctx context.Context, by Actor, v *view, c *Chore, w Waiting, assigneeID, who string) (Undo, error) {
	before := *v.task(c.ID)
	all, err := m.Store.StandIns(ctx)
	if err != nil {
		return nil, err
	}
	was, had := all[c.ID]
	// Written first, as when a day changes hands: whose chore it is, or whose turn it was.
	in := c.arranged.written
	if slices.Contains(c.Turns, w.PersonID) {
		in.AssigneeID, in.Who = assigneeID, who
	}
	in.Day, in.PersonID, in.Away = w.Day, by.ID, false
	if err := m.Store.SetStandIn(ctx, in); err != nil {
		return nil, err
	}
	putBack := func(ctx context.Context) error {
		if had {
			return m.Store.SetStandIn(ctx, was)
		}
		return m.Store.EndStandIn(ctx, c.ID)
	}
	due := opentodo.Due{Date: w.Day}
	if before.Due != nil {
		due = *before.Due // keeps a time that was set in OpenTodo
		due.Date = w.Day
	}
	open := v.held(assigneeID, who)
	open["due"] = due
	if _, err := by.Caller.PatchTask(ctx, c.ID, open); err != nil {
		return nil, errors.Join(gone(err), putBack(ctx))
	}
	if err := m.settle(ctx, by, c.ID); err != nil {
		return nil, err
	}
	return func(ctx context.Context, by Actor) error {
		defer m.locks.lock(c.ID)()
		now, err := m.view(ctx, by)
		if err != nil {
			return err
		}
		if open := now.chore(c.ID); open == nil || open.Day != w.Day {
			return errTaken
		}
		if err := putBack(ctx); err != nil {
			return err
		}
		back := v.held(before.AssigneeID, text(before, v.lists.Who))
		back["due"] = before.Due
		_, err = by.Caller.PatchTask(ctx, c.ID, back)
		return gone(err)
	}, nil
}
