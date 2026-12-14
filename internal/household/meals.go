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

// Meal is what there is to eat on a day, for breakfast, lunch or whatever the home plans. Each has one dish.
type Meal struct {
	Day string `json:"day"`
	// MealtimeID is a section of the list, or empty when nobody said which, or when that one was removed.
	MealtimeID string `json:"mealtimeId"`
	Dish       string `json:"dish"`
	// CookID is nil while nobody said who cooks.
	CookID *string `json:"cookId"`
	task   *opentodo.Task
}

// repeats says whether it comes from one that repeats, which only OpenTodo can make.
func (d *Meal) repeats() bool { return d.task.Recurrence != "" || d.task.SeriesID != "" }

const (
	mealLock = "meals"
	// allMeals is how long every meal is sent; of older ones only the last of each dish at each mealtime, up to remembered.
	allMeals   = 7 * 24 * time.Hour
	remembered = 365 * 24 * time.Hour
)

func (s *source) addMeals(h *Household, l Lists, now time.Time) {
	h.Mealtimes = s.sectionsOf(l.Meals)
	all := []Meal{}
	for i, t := range s.meals {
		day := cmp.Or(t.OccurrenceDate, dayOf(&t))
		if t.DeletedAt != nil || t.ParentID != "" || t.Skipped || day < now.Add(-remembered).Format(time.DateOnly) || strings.TrimSpace(t.Title) == "" {
			continue
		}
		all = append(all, Meal{day, sectionOf(h.Mealtimes, t), strings.TrimSpace(t.Title), h.holder(t.AssigneeID, text(t, l.Cook)), &s.meals[i]})
	}
	// The newest first, and of one meal what was chosen for it before what repeats.
	slices.SortStableFunc(all, func(a, b Meal) int {
		once := func(d Meal) int {
			if d.repeats() {
				return 1
			}
			return 0
		}
		return cmp.Or(cmp.Compare(b.Day, a.Day), cmp.Compare(a.MealtimeID, b.MealtimeID), cmp.Compare(once(a), once(b)), cmp.Compare(a.task.Position, b.task.Position), cmp.Compare(a.task.ID, b.task.ID))
	})
	old := now.Add(-allMeals).Format(time.DateOnly)
	for _, d := range all {
		n := len(h.Meals)
		if n > 0 && h.Meals[n-1].Day == d.Day && h.Meals[n-1].MealtimeID == d.MealtimeID {
			continue
		}
		if d.Day < old && slices.ContainsFunc(h.Meals, func(o Meal) bool { return o.MealtimeID == d.MealtimeID && same(o.Dish, d.Dish) }) {
			continue
		}
		h.Meals = append(h.Meals, d)
	}
}

// meals is the view of someone who can change meals and recipes.
func (m *Home) meals(ctx context.Context, by Actor) (*view, error) {
	v, err := m.view(ctx, by)
	if err == nil && slices.Contains(v.Missing, "meals") {
		return nil, errNotReady
	}
	return v, err
}

func (v *view) meal(day, mealtimeID string) *Meal {
	i := slices.IndexFunc(v.Meals, func(d Meal) bool { return d.Day == day && d.MealtimeID == mealtimeID })
	if i < 0 {
		return nil
	}
	return &v.Meals[i]
}

// SetMeal says what there is at a mealtime of a day, and who cooks, or nobody.
func (m *Home) SetMeal(ctx context.Context, by Actor, key, day, mealtimeID, dish string, cookID *string) (Undo, error) {
	defer m.locks.lock(mealLock)()
	dish = strings.Join(strings.Fields(dish), " ")
	if dish == "" {
		return nil, errEmpty
	}
	if _, err := time.Parse(time.DateOnly, day); err != nil {
		return nil, errMissing
	}
	v, err := m.meals(ctx, by)
	if err != nil {
		return nil, err
	}
	if mealtimeID != "" && !slices.ContainsFunc(v.Mealtimes, func(s Section) bool { return s.ID == mealtimeID }) {
		return nil, errMissing
	}
	assigneeID, who, err := v.holding(cookID)
	if err != nil {
		return nil, err
	}
	p := map[string]any{"title": dish, "assignee_id": orNull(assigneeID), "fields": map[string]any{v.lists.Cook: orNull(who)}}
	was := v.meal(day, mealtimeID)
	if was != nil && was.Dish == dish && is(was.CookID, cookID) {
		return nothing, nil
	}
	if was == nil || was.repeats() {
		p["project_id"], p["section_id"], p["due"] = v.lists.Meals, orNull(mealtimeID), opentodo.Due{Date: day}
		made, err := by.Caller.CreateTask(opentodo.WithKey(ctx, key), p)
		if err != nil {
			return nil, gone(err)
		}
		return func(ctx context.Context, by Actor) error {
			return m.ifStill(ctx, by, day, mealtimeID, dish, cookID, func() error { return by.Caller.DeleteTask(ctx, made.ID) })
		}, nil
	}
	if _, err := by.Caller.PatchTask(ctx, was.task.ID, p); err != nil {
		return nil, gone(err)
	}
	back := map[string]any{"title": was.task.Title, "assignee_id": orNull(was.task.AssigneeID), "fields": map[string]any{v.lists.Cook: orNull(text(*was.task, v.lists.Cook))}}
	return func(ctx context.Context, by Actor) error {
		return m.ifStill(ctx, by, day, mealtimeID, dish, cookID, func() error {
			_, err := by.Caller.PatchTask(ctx, was.task.ID, back)
			return err
		})
	}, nil
}

// ifStill runs change unless somebody chose something else since.
func (m *Home) ifStill(ctx context.Context, by Actor, day, mealtimeID, dish string, cookID *string, change func() error) error {
	defer m.locks.lock(mealLock)()
	v, err := m.meals(ctx, by)
	if err != nil {
		return err
	}
	if now := v.meal(day, mealtimeID); now == nil || now.Dish != dish || !is(now.CookID, cookID) {
		return errTaken
	}
	return gone(change())
}

// RemoveMeal leaves a mealtime of a day without a dish.
func (m *Home) RemoveMeal(ctx context.Context, by Actor, day, mealtimeID string) (Undo, error) {
	defer m.locks.lock(mealLock)()
	v, err := m.meals(ctx, by)
	if err != nil {
		return nil, err
	}
	was := v.meal(day, mealtimeID)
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
		defer m.locks.lock(mealLock)()
		v, err := m.meals(ctx, by)
		if err != nil {
			return err
		}
		if now := v.meal(day, mealtimeID); now != nil && !now.repeats() {
			return errTaken
		}
		_, err = by.Caller.PatchTask(ctx, was.task.ID, map[string]any{"deleted_at": nil})
		return gone(err)
	}, nil
}

// CloseMeals ticks the meals whose day is over, so that they are not overdue in OpenTodo.
func (m *Home) CloseMeals(ctx context.Context, open *opentodo.Client) error {
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil || lists.Meals == "" {
		return err
	}
	people, err := m.Store.Tokens(ctx, m.Now())
	if err != nil {
		return err
	}
	defer m.locks.lock(mealLock)()
	for _, p := range people {
		c := open.WithToken(p.Token)
		tasks, err := c.Tasks(ctx, lists.Meals)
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
