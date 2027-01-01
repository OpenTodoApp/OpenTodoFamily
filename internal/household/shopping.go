package household

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"slices"
	"strings"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Entry is one thing of a line such as "milk, 6 eggs". The app has split it and knows the section.
type Entry struct {
	Name      string `json:"name"`
	Quantity  string `json:"quantity"`
	SectionID string `json:"sectionId"`
}

// maxEntries is more than anyone types at once.
const maxEntries = 100

// AddShopping puts things on the list. One that is there already is not added twice, and one that was bought comes back.
func (m *Home) AddShopping(ctx context.Context, by Actor, key string, entries []Entry) (Undo, error) {
	if len(entries) == 0 || len(entries) > maxEntries {
		return nil, errEmpty
	}
	defer m.locks.lock("shopping")()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	var undos []Undo
	for i, e := range entries {
		e.Name, e.Quantity = strings.TrimSpace(e.Name), strings.TrimSpace(e.Quantity)
		if e.Name == "" {
			return nil, errEmpty
		}
		p := map[string]any{"title": e.Name, "project_id": v.lists.Shopping, "reuse": true, "fields": map[string]any{v.lists.Quantity: orNull(e.Quantity)}}
		if slices.ContainsFunc(v.Aisles, func(a Section) bool { return a.ID == e.SectionID }) {
			p["section_id"] = e.SectionID
		}
		got, err := by.Caller.CreateTask(opentodo.WithKey(ctx, fmt.Sprintf("%s-%d", key, i)), p)
		if err != nil {
			return nil, gone(err)
		}
		if got.Reused == "" {
			undos = append(undos, func(ctx context.Context, by Actor) error { return gone(by.Caller.DeleteTask(ctx, got.ID)) })
			continue
		}
		was := text(*got, v.lists.Quantity)
		// Bought before: last week's quantity says nothing about today's.
		if want := e.Quantity; want != was && (want != "" || got.Reused == "reopened") {
			if err := m.quantity(ctx, by, v, got.ID, want); err != nil {
				return nil, err
			}
			undos = append(undos, func(ctx context.Context, by Actor) error { return m.quantity(ctx, by, v, got.ID, was) })
		}
		if got.Reused == "reopened" {
			back, err := nobodys(ctx, by, got)
			if err != nil {
				return nil, err
			}
			undos = append(undos, back)
			at := m.Now().UnixMilli()
			if old := v.task(got.ID); old != nil && old.CompletedAt != nil {
				at = int64(*old.CompletedAt)
			}
			undos = append(undos, func(ctx context.Context, by Actor) error {
				_, err := by.Caller.PatchTask(ctx, got.ID, map[string]any{"completed_at": at})
				return gone(err)
			})
		}
	}
	return func(ctx context.Context, by Actor) error {
		var errs []error
		for _, undo := range undos {
			errs = append(errs, undo(ctx, by))
		}
		return errors.Join(errs...)
	}, nil
}

func (m *Home) quantity(ctx context.Context, by Actor, v *view, id, quantity string) error {
	_, err := by.Caller.PatchTask(ctx, id, map[string]any{"fields": map[string]any{v.lists.Quantity: orNull(quantity)}})
	return gone(err)
}

// onItem runs change when id is a thing on the shopping list, or on another list that is seen here.
func (m *Home) onItem(ctx context.Context, by Actor, id string, change func(v *view, t *opentodo.Task) (Undo, error)) (Undo, error) {
	defer m.locks.lock(id)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	here := [][]opentodo.Task{v.src.shopping}
	for _, l := range v.Lists {
		here = append(here, v.src.others[l.ID])
	}
	if !by.Shared {
		here = append(here, v.src.inbox)
	}
	for _, things := range here {
		if i := slices.IndexFunc(things, func(t opentodo.Task) bool { return t.ID == id && t.DeletedAt == nil }); i >= 0 {
			return change(v, &things[i])
		}
	}
	return nil, errMissing
}

// TickItem says whether a thing is in the trolley. Saying it twice changes nothing.
func (m *Home) TickItem(ctx context.Context, by Actor, id string, ticked bool) (Undo, error) {
	return m.onItem(ctx, by, id, func(_ *view, t *opentodo.Task) (Undo, error) {
		if (t.CompletedAt != nil) == ticked {
			return nothing, nil
		}
		at := any(nil)
		if ticked {
			at = m.Now().UnixMilli()
		}
		if _, err := by.Caller.PatchTask(ctx, id, map[string]any{"completed_at": at}); err != nil {
			return nil, gone(err)
		}
		return func(ctx context.Context, by Actor) error {
			_, err := m.TickItem(ctx, by, id, !ticked)
			return err
		}, nil
	})
}

// EmptyCart puts away what is in the trolley, which otherwise goes by itself after two days. Nothing changes in OpenTodo,
// where each thing stays ticked off.
func (m *Home) EmptyCart(ctx context.Context, by Actor) (Undo, error) {
	defer m.locks.lock("cart")()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	if !slices.ContainsFunc(v.Shopping, func(i Item) bool { return i.TickedAt > 0 }) {
		return nothing, nil
	}
	was, err := m.Store.CartEmptied(ctx)
	if err != nil {
		return nil, err
	}
	at := m.Now().UnixMilli()
	if err := m.Store.SetCartEmptied(ctx, at); err != nil {
		return nil, err
	}
	return func(ctx context.Context, _ Actor) error {
		defer m.locks.lock("cart")()
		if now, err := m.Store.CartEmptied(ctx); err != nil || now != at {
			return err // emptied again since
		}
		return m.Store.SetCartEmptied(ctx, was)
	}, nil
}

// nobodys clears who got a thing the last time, now that it is on the list again: OpenTodo keeps them.
func nobodys(ctx context.Context, by Actor, t *opentodo.Task) (Undo, error) {
	was := t.AssigneeID
	if was == "" {
		return nothing, nil
	}
	return func(ctx context.Context, by Actor) error { return assign(ctx, by, t.ID, was) }, assign(ctx, by, t.ID, "")
}

func assign(ctx context.Context, by Actor, id, personID string) error {
	_, err := by.Caller.PatchTask(ctx, id, map[string]any{"assignee_id": orNull(personID)})
	return gone(err)
}

// ClaimItem says who gets a thing, or nobody. was is who had it on the screen: when it is somebody else's by now, it stays
// theirs.
func (m *Home) ClaimItem(ctx context.Context, by Actor, id string, person, was *string) (Undo, error) {
	return m.onItem(ctx, by, id, func(v *view, t *opentodo.Task) (Undo, error) {
		to := ""
		if person != nil {
			to = *person
			p := v.person(to)
			if p == nil || !p.Account {
				return nil, errMissing
			}
			if l := v.list(cmp.Or(t.ProjectID, inbox)); l != nil && !l.sees(to, by) {
				return nil, errMissing
			}
		}
		has := v.holder(t.AssigneeID, "")
		switch {
		case has != nil && *has == to, has == nil && to == "":
			return nothing, nil
		case has != nil && (was == nil || *was != *has):
			return nil, errTaken
		}
		if err := assign(ctx, by, id, to); err != nil {
			return nil, err
		}
		return func(ctx context.Context, by Actor) error {
			_, err := m.ClaimItem(ctx, by, id, has, person)
			return err
		}, nil
	})
}

// RemoveItem takes a thing off its list.
func (m *Home) RemoveItem(ctx context.Context, by Actor, id string) (Undo, error) {
	return m.onItem(ctx, by, id, func(*view, *opentodo.Task) (Undo, error) {
		if err := by.Caller.DeleteTask(ctx, id); err != nil {
			return nil, gone(err)
		}
		return func(ctx context.Context, by Actor) error {
			_, err := by.Caller.PatchTask(ctx, id, map[string]any{"deleted_at": nil})
			return gone(err)
		}, nil
	})
}
