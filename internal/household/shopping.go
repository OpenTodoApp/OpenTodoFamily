package household

import (
	"context"
	"errors"
	"fmt"
	"slices"
	"strings"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Entry is one thing of a line such as "milk, 6 eggs". The app has split it and knows the aisle.
type Entry struct {
	Name     string `json:"name"`
	Quantity string `json:"quantity"`
	AisleID  string `json:"aisleId"`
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
		if slices.ContainsFunc(v.Aisles, func(a Aisle) bool { return a.ID == e.AisleID }) {
			p["section_id"] = e.AisleID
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

// MoveItem puts a thing in an aisle, where it also comes back next time.
func (m *Home) MoveItem(ctx context.Context, by Actor, id, aisleID string) (Undo, error) {
	return m.onItem(ctx, by, id, func(v *view, t *opentodo.Task) (Undo, error) {
		if t.ProjectID != v.lists.Shopping {
			return nil, errMissing // only the shopping list has aisles
		}
		if aisleID != "" && !slices.ContainsFunc(v.Aisles, func(a Aisle) bool { return a.ID == aisleID }) {
			return nil, errMissing
		}
		was := t.SectionID
		if _, err := by.Caller.PatchTask(ctx, id, map[string]any{"section_id": orNull(aisleID)}); err != nil {
			return nil, gone(err)
		}
		return func(ctx context.Context, by Actor) error {
			_, err := m.MoveItem(ctx, by, id, was)
			return err
		}, nil
	})
}

// OrderAisles puts the aisles in the order of the shop. ids must be all of them.
func (m *Home) OrderAisles(ctx context.Context, by Actor, ids []string) (Undo, error) {
	defer m.locks.lock("aisles")()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	was := make([]string, 0, len(v.Aisles))
	for _, a := range v.Aisles {
		was = append(was, a.ID)
	}
	a, b := slices.Sorted(slices.Values(was)), slices.Sorted(slices.Values(ids))
	if !slices.Equal(a, b) {
		return nil, errTaken // someone added or removed one
	}
	for i, id := range ids {
		at := slices.IndexFunc(v.Aisles, func(a Aisle) bool { return a.ID == id })
		if v.Aisles[at].position == float64(i+1) {
			continue
		}
		if _, err := by.Caller.PatchSection(ctx, id, map[string]any{"position": i + 1}); err != nil {
			return nil, gone(err)
		}
	}
	return func(ctx context.Context, by Actor) error {
		_, err := m.OrderAisles(ctx, by, was)
		return err
	}, nil
}
