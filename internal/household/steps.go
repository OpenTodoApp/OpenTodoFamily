package household

import (
	"cmp"
	"context"
	"errors"
	"net/http"
	"slices"
	"strings"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Step is one of the things that make up a chore, in order. In OpenTodo it is a subtask, and its title tells it apart.
type Step struct {
	Title string `json:"title"`
	Done  bool   `json:"done,omitempty"`
}

// maxSteps is how many a chore may have: more is a list, not a chore.
const maxSteps = 30

// stepsOf gives the subtasks of a chore in their order.
func (s *source) stepsOf(choreID string) []opentodo.Task {
	var all []opentodo.Task
	for _, t := range s.chores {
		if t.ParentID == choreID && t.DeletedAt == nil && t.SeriesID == "" && strings.TrimSpace(t.Title) != "" {
			all = append(all, t)
		}
	}
	slices.SortStableFunc(all, func(a, b opentodo.Task) int {
		return cmp.Or(cmp.Compare(a.Position, b.Position), cmp.Compare(a.ID, b.ID))
	})
	return all
}

func (s *source) steps(choreID string) []Step {
	var all []Step
	for _, t := range s.stepsOf(choreID) {
		all = append(all, Step{strings.TrimSpace(t.Title), t.CompletedAt != nil})
	}
	return all
}

// stepTitles are the steps a person wrote, each once.
func stepTitles(steps []string) ([]string, error) {
	titles := []string{}
	for _, title := range steps {
		title = strings.Join(strings.Fields(title), " ")
		if title != "" && !slices.ContainsFunc(titles, func(t string) bool { return same(t, title) }) {
			titles = append(titles, title)
		}
	}
	if len(titles) > maxSteps {
		return nil, errMissing
	}
	return titles, nil
}

// setSteps makes the steps of a chore those that a person wrote. One that keeps its title keeps its tick. The undo puts
// back exactly what was there, also when only a part could be written. Sent again it finds them by their titles.
func (m *Home) setSteps(ctx context.Context, by Actor, v *view, choreID string, titles []string) (Undo, error) {
	var back []Undo
	undo := func(ctx context.Context, by Actor) error {
		var errs []error
		for _, u := range slices.Backward(back) {
			errs = append(errs, u(ctx, by))
		}
		return errors.Join(errs...)
	}
	patch := func(id string, change, was map[string]any) error {
		if _, err := by.Caller.PatchTask(ctx, id, change); err != nil {
			return gone(err)
		}
		back = append(back, func(ctx context.Context, by Actor) error {
			_, err := by.Caller.PatchTask(ctx, id, was)
			return gone(err)
		})
		return nil
	}
	old := v.src.stepsOf(choreID)
	for i, title := range titles {
		position := float64(i + 1)
		at := slices.IndexFunc(old, func(t opentodo.Task) bool { return same(t.Title, title) })
		if at < 0 {
			made, err := by.Caller.CreateTask(ctx, map[string]any{
				"project_id": v.lists.Chores, "parent_id": choreID, "title": title, "position": position,
			})
			if err != nil {
				return undo, gone(err)
			}
			back = append(back, func(ctx context.Context, by Actor) error { return gone(by.Caller.DeleteTask(ctx, made.ID)) })
			continue
		}
		t := old[at]
		old = slices.Delete(old, at, at+1)
		if t.Position != position || t.Title != title {
			if err := patch(t.ID, map[string]any{"title": title, "position": position}, map[string]any{"title": t.Title, "position": t.Position}); err != nil {
				return undo, err
			}
		}
	}
	for _, t := range old {
		if err := by.Caller.DeleteTask(ctx, t.ID); err != nil {
			return undo, gone(err)
		}
		back = append(back, func(ctx context.Context, by Actor) error {
			_, err := by.Caller.PatchTask(ctx, t.ID, map[string]any{"deleted_at": nil})
			return gone(err)
		})
	}
	if len(titles) > 0 {
		// Each day begins with the first one, also when it was finished in OpenTodo. Before 1.21 it does not know this, and
		// then only what is finished here opens the steps again.
		_, err := by.Caller.PatchTask(ctx, choreID, map[string]any{"reopen_subtasks": true})
		if err != nil && !opentodo.IsStatus(err, http.StatusBadRequest) {
			return undo, gone(err)
		}
	}
	return undo, nil
}

// stepsAgain opens the steps of a chore that went on to its next day, where OpenTodo did not. The day itself is done
// whatever happens here.
func (m *Home) stepsAgain(ctx context.Context, by Actor, v *view, c *Chore) {
	if c.Repeat == nil || len(c.Steps) == 0 {
		return
	}
	all, err := by.Caller.Tasks(ctx, v.lists.Chores)
	if err != nil {
		return
	}
	for _, t := range all {
		if t.ParentID == c.ID && t.CompletedAt != nil && t.DeletedAt == nil && t.SeriesID == "" {
			_, _ = by.Caller.PatchTask(ctx, t.ID, map[string]any{"completed_at": nil})
		}
	}
}

// TickStep ticks a step of the day that the person saw, or opens it again. The last one does not finish the chore: the
// app asks for that with a tick, which says who did it.
func (m *Home) TickStep(ctx context.Context, by Actor, choreID, day, title string, on bool) (Undo, error) {
	defer m.locks.lock(choreID)()
	v, err := m.view(ctx, by)
	if err != nil {
		return nil, err
	}
	c := v.chore(choreID)
	if c == nil || c.Day != "" && c.Day != day {
		return tooLate, nil // the day is done, and its steps are open again for the next
	}
	if c.arranged.missed { // yesterday's steps are not opened yet
		if err := m.settle(ctx, by, choreID); err != nil {
			return nil, err
		}
		if v, err = m.view(ctx, by); err != nil {
			return nil, err
		}
	}
	all := v.src.stepsOf(choreID)
	i := slices.IndexFunc(all, func(t opentodo.Task) bool { return same(t.Title, title) })
	if i < 0 {
		return nil, errMissing
	}
	if (all[i].CompletedAt != nil) == on {
		return nothing, nil // asked twice
	}
	id := all[i].ID
	set := func(on bool) Undo {
		return func(ctx context.Context, by Actor) error {
			var at any
			if on {
				at = m.Now().UnixMilli()
			}
			_, err := by.Caller.PatchTask(ctx, id, map[string]any{"completed_at": at})
			return gone(err)
		}
	}
	return set(!on), set(on)(ctx, by)
}

// stepsBack puts the steps of a day that is open again as they were before it was finished.
func (m *Home) stepsBack(ctx context.Context, by Actor, v *view, was []opentodo.Task) error {
	now := v.src.chores
	for _, before := range was {
		i := slices.IndexFunc(now, func(t opentodo.Task) bool { return t.ID == before.ID })
		if i < 0 || (now[i].CompletedAt != nil) == (before.CompletedAt != nil) {
			continue
		}
		var at any
		if before.CompletedAt != nil {
			at = before.CompletedAt.Time().UnixMilli()
		}
		if _, err := by.Caller.PatchTask(ctx, before.ID, map[string]any{"completed_at": at}); err != nil {
			return gone(err)
		}
	}
	return nil
}
