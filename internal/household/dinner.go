package household

import (
	"cmp"
	"context"
	"errors"
	"slices"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Dinner is the dish of one day. A day has one.
type Dinner struct {
	Day  string `json:"day"`
	Dish string `json:"dish"`
	// CookID is nil while nobody said who cooks.
	CookID *string `json:"cookId"`
	task   *opentodo.Task
}

// repeats says whether it comes from a dinner that repeats, which only OpenTodo can make.
func (d *Dinner) repeats() bool { return d.task.Recurrence != "" || d.task.SeriesID != "" }

const (
	dinnerLock = "dinner"
	// allDinners is how long every dinner is sent; of older ones only the last of each dish, up to remembered.
	allDinners = 7 * 24 * time.Hour
	remembered = 365 * 24 * time.Hour
)

func (s *source) addDinners(h *Household, l Lists, now time.Time) {
	all := []Dinner{}
	for i, t := range s.dinners {
		day := cmp.Or(t.OccurrenceDate, dayOf(&t))
		if t.DeletedAt != nil || t.ParentID != "" || t.Skipped || day < now.Add(-remembered).Format(time.DateOnly) || strings.TrimSpace(t.Title) == "" {
			continue
		}
		all = append(all, Dinner{day, strings.TrimSpace(t.Title), h.holder(t.AssigneeID, text(t, l.Cook)), &s.dinners[i]})
	}
	// The newest first, and of one day what was chosen for it before what repeats.
	slices.SortStableFunc(all, func(a, b Dinner) int {
		once := func(d Dinner) int {
			if d.repeats() {
				return 1
			}
			return 0
		}
		return cmp.Or(cmp.Compare(b.Day, a.Day), cmp.Compare(once(a), once(b)), cmp.Compare(a.task.Position, b.task.Position), cmp.Compare(a.task.ID, b.task.ID))
	})
	old := now.Add(-allDinners).Format(time.DateOnly)
	for _, d := range all {
		n := len(h.Dinners)
		if n > 0 && h.Dinners[n-1].Day == d.Day {
			continue
		}
		if d.Day < old && slices.ContainsFunc(h.Dinners, func(o Dinner) bool { return same(o.Dish, d.Dish) }) {
			continue
		}
		h.Dinners = append(h.Dinners, d)
	}
}

// dinners is the view of someone who can change dinners and recipes.
func (m *Home) dinners(ctx context.Context, by Actor) (*view, error) {
	v, err := m.view(ctx, by)
	if err == nil && slices.Contains(v.Missing, "dinner") {
		return nil, errNotReady
	}
	return v, err
}

func (v *view) dinner(day string) *Dinner {
	i := slices.IndexFunc(v.Dinners, func(d Dinner) bool { return d.Day == day })
	if i < 0 {
		return nil
	}
	return &v.Dinners[i]
}

// SetDinner says what a day's dinner is and who cooks, or nobody. The day keeps one dinner.
func (m *Home) SetDinner(ctx context.Context, by Actor, key, day, dish string, cookID *string) (Undo, error) {
	defer m.locks.lock(dinnerLock)()
	dish = strings.Join(strings.Fields(dish), " ")
	if dish == "" {
		return nil, errEmpty
	}
	if _, err := time.Parse(time.DateOnly, day); err != nil {
		return nil, errMissing
	}
	v, err := m.dinners(ctx, by)
	if err != nil {
		return nil, err
	}
	assigneeID, who, err := v.holding(cookID)
	if err != nil {
		return nil, err
	}
	p := map[string]any{"title": dish, "assignee_id": orNull(assigneeID), "fields": map[string]any{v.lists.Cook: orNull(who)}}
	was := v.dinner(day)
	if was != nil && was.Dish == dish && is(was.CookID, cookID) {
		return nothing, nil
	}
	if was == nil || was.repeats() {
		p["project_id"], p["due"] = v.lists.Dinner, opentodo.Due{Date: day}
		made, err := by.Caller.CreateTask(opentodo.WithKey(ctx, key), p)
		if err != nil {
			return nil, gone(err)
		}
		return func(ctx context.Context, by Actor) error {
			return m.ifStill(ctx, by, day, dish, cookID, func() error { return by.Caller.DeleteTask(ctx, made.ID) })
		}, nil
	}
	if _, err := by.Caller.PatchTask(ctx, was.task.ID, p); err != nil {
		return nil, gone(err)
	}
	back := map[string]any{"title": was.task.Title, "assignee_id": orNull(was.task.AssigneeID), "fields": map[string]any{v.lists.Cook: orNull(text(*was.task, v.lists.Cook))}}
	return func(ctx context.Context, by Actor) error {
		return m.ifStill(ctx, by, day, dish, cookID, func() error {
			_, err := by.Caller.PatchTask(ctx, was.task.ID, back)
			return err
		})
	}, nil
}

// ifStill runs change unless somebody chose another dinner since.
func (m *Home) ifStill(ctx context.Context, by Actor, day, dish string, cookID *string, change func() error) error {
	defer m.locks.lock(dinnerLock)()
	v, err := m.dinners(ctx, by)
	if err != nil {
		return err
	}
	if now := v.dinner(day); now == nil || now.Dish != dish || !is(now.CookID, cookID) {
		return errTaken
	}
	return gone(change())
}

// RemoveDinner leaves a day without a dinner.
func (m *Home) RemoveDinner(ctx context.Context, by Actor, day string) (Undo, error) {
	defer m.locks.lock(dinnerLock)()
	v, err := m.dinners(ctx, by)
	if err != nil {
		return nil, err
	}
	was := v.dinner(day)
	switch {
	case was == nil:
		return nothing, nil
	case was.repeats():
		return nil, errRepeats
	}
	if err := by.Caller.DeleteTask(ctx, was.task.ID); err != nil {
		return nil, gone(err)
	}
	return func(ctx context.Context, by Actor) error {
		defer m.locks.lock(dinnerLock)()
		v, err := m.dinners(ctx, by)
		if err != nil {
			return err
		}
		if now := v.dinner(day); now != nil && !now.repeats() {
			return errTaken
		}
		_, err = by.Caller.PatchTask(ctx, was.task.ID, map[string]any{"deleted_at": nil})
		return gone(err)
	}, nil
}

// CloseDinners ticks the dinners whose day is over, so that they are not overdue in OpenTodo.
func (m *Home) CloseDinners(ctx context.Context, open *opentodo.Client) error {
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil || lists.Dinner == "" {
		return err
	}
	people, err := m.Store.Tokens(ctx, m.Now())
	if err != nil {
		return err
	}
	defer m.locks.lock(dinnerLock)()
	for _, p := range people {
		c := open.WithToken(p.Token)
		tasks, err := c.Tasks(ctx, lists.Dinner)
		if opentodo.IsStatus(err, 401) || opentodo.IsStatus(err, 403) || opentodo.IsStatus(err, 404) {
			continue // someone who is out, or whose sign-in ended
		}
		if err != nil {
			return err
		}
		today := m.Now().Format(time.DateOnly)
		var errs []error
		for _, t := range tasks {
			if t.DeletedAt != nil || t.CompletedAt != nil || t.ParentID != "" || t.Due == nil || t.Due.Date >= today {
				continue
			}
			_, err := c.PatchTask(ctx, t.ID, map[string]any{"completed_at": m.Now().UnixMilli()})
			errs = append(errs, err)
		}
		return errors.Join(errs...)
	}
	return nil
}
