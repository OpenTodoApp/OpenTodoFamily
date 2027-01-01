package household

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// Meal is what there is to eat on a day, for breakfast, lunch or whatever the home plans. Several dishes are
// one title with a plus between them, as someone would write it in OpenTodo: "Spaghetti + Pesto".
type Meal struct {
	Day string `json:"day"`
	// MealtimeID is a section of the list, or empty when nobody said which, or when that one was removed.
	MealtimeID string `json:"mealtimeId"`
	Dish       string `json:"dish"`
	// CookID is nil while nobody said who cooks.
	CookID *string `json:"cookId"`
	// Mealie says that it comes from Mealie's meal plan, and is changed there.
	Mealie bool `json:"mealie,omitempty"`
	task   *opentodo.Task
}

// repeats says whether it comes from one that repeats, which only OpenTodo can make.
func (d *Meal) repeats() bool { return d.task.Recurrence != "" || d.task.SeriesID != "" }

const (
	mealLock = "meals"
	// allMeals is how long every meal is sent; of older ones only the last of each dish at each mealtime, up to remembered.
	allMeals   = 14 * 24 * time.Hour
	remembered = 365 * 24 * time.Hour
)

// planned is every meal of the last year and to come, the newest first and one for each mealtime of a day.
func (s *source) planned(h *Household, l Lists, now time.Time) []Meal {
	all := []Meal{}
	for i, t := range s.meals {
		day := cmp.Or(t.OccurrenceDate, dayOf(&t))
		if t.DeletedAt != nil || t.ParentID != "" || t.Skipped || day < now.Add(-remembered).Format(time.DateOnly) || strings.TrimSpace(t.Title) == "" {
			continue
		}
		all = append(all, Meal{Day: day, MealtimeID: sectionOf(h.Mealtimes, t), Dish: strings.TrimSpace(t.Title), CookID: h.holder(t.AssigneeID, text(t, l.Cook)),
			Mealie: s.mealiePlan && isFromMealie(t), task: &s.meals[i]})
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
	return slices.CompactFunc(all, func(a, b Meal) bool { return a.Day == b.Day && a.MealtimeID == b.MealtimeID })
}

func (s *source) addMeals(h *Household, l Lists, now time.Time) {
	h.Mealtimes = ready(s.sectionsOf(l.Meals), func(w words, m Section) (string, bool) {
		if same(m.Name, w.snack) {
			return "snack", true
		}
		i := slices.IndexFunc(w.mealtimes, func(name string) bool { return same(m.Name, name) })
		if i < 0 {
			return "", false
		}
		return usualMeals[i], true
	})
	old := now.Add(-allMeals).Format(time.DateOnly)
	for _, d := range s.planned(h, l, now) {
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

// WeekOfMeals is everything there was on seven days, also long ago.
func (m *Home) WeekOfMeals(ctx context.Context, by Actor, from string) ([]Meal, error) {
	first, err := time.Parse(time.DateOnly, from)
	if err != nil {
		return nil, errMissing
	}
	v, err := m.meals(ctx, by)
	if err != nil {
		return nil, err
	}
	end := first.AddDate(0, 0, 7).Format(time.DateOnly)
	return slices.DeleteFunc(v.src.planned(v.Household, v.lists, m.Now()), func(d Meal) bool { return d.Day < from || d.Day >= end }), nil
}

// put is what a change left at a mealtime, and how to take it back. An empty dish is none.
type put struct {
	day, mealtimeID, dish string
	cookID                *string
	back                  func(context.Context, Actor) error
}

// still says whether nobody has changed it since.
func (p *put) still(v *view) bool {
	now := v.meal(p.day, p.mealtimeID)
	if p.dish == "" {
		return now == nil || now.repeats()
	}
	return now != nil && now.Dish == p.dish && is(now.CookID, p.cookID)
}

// takeBack undoes what is still as it was left, and refuses when nothing is.
func (m *Home) takeBack(all ...*put) Undo {
	return func(ctx context.Context, by Actor) error {
		defer m.locks.lock(mealLock)()
		v, err := m.meals(ctx, by)
		if err != nil {
			return err
		}
		all := slices.DeleteFunc(slices.Clone(all), func(p *put) bool { return !p.still(v) })
		if len(all) == 0 {
			return errTaken
		}
		var errs []error
		for _, p := range all {
			errs = append(errs, gone(p.back(ctx, by)))
		}
		return errors.Join(errs...)
	}
}

// set chooses a dish for a mealtime of a day. It gives nil when it was so already.
func (v *view) set(ctx context.Context, by Actor, day, mealtimeID, dish string, cookID *string) (*put, error) {
	if _, err := time.Parse(time.DateOnly, day); err != nil {
		return nil, errMissing
	}
	if mealtimeID != "" && !slices.ContainsFunc(v.Mealtimes, func(s Section) bool { return s.ID == mealtimeID }) {
		return nil, errMissing
	}
	assigneeID, who, err := v.holding(cookID)
	if err != nil {
		return nil, err
	}
	p := map[string]any{"title": dish, "assignee_id": orNull(assigneeID), "fields": map[string]any{v.lists.Cook: orNull(who)}}
	done := &put{day: day, mealtimeID: mealtimeID, dish: dish, cookID: cookID}
	was := v.meal(day, mealtimeID)
	if was != nil && was.Mealie {
		return nil, errMealie
	}
	if was != nil && was.Dish == dish && is(was.CookID, cookID) {
		return nil, nil
	}
	if was == nil || was.repeats() {
		p["project_id"], p["section_id"], p["due"] = v.lists.Meals, orNull(mealtimeID), opentodo.Due{Date: day}
		made, err := by.Caller.CreateTask(ctx, p)
		if err != nil {
			return nil, gone(err)
		}
		done.back = func(ctx context.Context, by Actor) error { return by.Caller.DeleteTask(ctx, made.ID) }
		return done, nil
	}
	if _, err := by.Caller.PatchTask(ctx, was.task.ID, p); err != nil {
		return nil, gone(err)
	}
	back := map[string]any{"title": was.task.Title, "assignee_id": orNull(was.task.AssigneeID), "fields": map[string]any{v.lists.Cook: orNull(text(*was.task, v.lists.Cook))}}
	done.back = func(ctx context.Context, by Actor) error {
		_, err := by.Caller.PatchTask(ctx, was.task.ID, back)
		return err
	}
	return done, nil
}

// clear leaves a mealtime of a day without a dish. It gives nil when there was none.
func (v *view) clear(ctx context.Context, by Actor, day, mealtimeID string) (*put, error) {
	was := v.meal(day, mealtimeID)
	switch {
	case was == nil:
		return nil, nil
	case was.Mealie:
		return nil, errMealie
	case was.repeats():
		return nil, errRepeats
	}
	if err := by.Caller.DeleteTask(ctx, was.task.ID); err != nil {
		return nil, gone(err)
	}
	return &put{day: day, mealtimeID: mealtimeID, back: func(ctx context.Context, by Actor) error {
		_, err := by.Caller.PatchTask(ctx, was.task.ID, map[string]any{"deleted_at": nil})
		return err
	}}, nil
}

func tidy(dish string) string { return strings.Join(strings.Fields(dish), " ") }

// SetMeal says what there is at a mealtime of a day, and who cooks, or nobody.
func (m *Home) SetMeal(ctx context.Context, by Actor, key, day, mealtimeID, dish string, cookID *string) (Undo, error) {
	if dish = tidy(dish); dish == "" {
		return nil, errEmpty
	}
	return m.changeMeal(ctx, by, func(v *view) (*put, error) {
		return v.set(opentodo.WithKey(ctx, key), by, day, mealtimeID, dish, cookID)
	})
}

// RemoveMeal leaves a mealtime of a day without a dish.
func (m *Home) RemoveMeal(ctx context.Context, by Actor, day, mealtimeID string) (Undo, error) {
	return m.changeMeal(ctx, by, func(v *view) (*put, error) { return v.clear(ctx, by, day, mealtimeID) })
}

func (m *Home) changeMeal(ctx context.Context, by Actor, change func(*view) (*put, error)) (Undo, error) {
	defer m.locks.lock(mealLock)()
	v, err := m.meals(ctx, by)
	if err != nil {
		return nil, err
	}
	p, err := change(v)
	if err != nil {
		return nil, err
	}
	if p == nil {
		return nothing, nil
	}
	return m.takeBack(p), nil
}

// MealChange is one of many at once. Was is the dish that the person saw there: when there is another one now, that meal
// is left alone. An empty Dish takes the meal away.
type MealChange struct {
	Day        string  `json:"day"`
	MealtimeID string  `json:"mealtime"`
	Was        string  `json:"was"`
	Dish       string  `json:"dish"`
	CookID     *string `json:"person"`
}

// mostMeals is more than two weeks of what a home eats.
const mostMeals = 200

// SetMeals changes the meals of a day or a week together. What repeats in OpenTodo stays.
func (m *Home) SetMeals(ctx context.Context, by Actor, key string, changes []MealChange) (Undo, error) {
	if len(changes) == 0 || len(changes) > mostMeals {
		return nil, errMissing
	}
	defer m.locks.lock(mealLock)()
	v, err := m.meals(ctx, by)
	if err != nil {
		return nil, err
	}
	var done []*put
	seen := map[[2]string]bool{}
	for i, c := range changes {
		at := [2]string{c.Day, c.MealtimeID}
		was, now := v.meal(c.Day, c.MealtimeID), ""
		if was != nil {
			now = was.Dish
		}
		if seen[at] || now != c.Was || was != nil && was.Mealie {
			continue // changed meanwhile, or planned in Mealie: left alone
		}
		seen[at] = true
		var p *put
		if dish := tidy(c.Dish); dish != "" {
			if c.CookID != nil && v.person(*c.CookID) == nil {
				c.CookID = nil // they cooked it last year, and have left
			}
			p, err = v.set(opentodo.WithKey(ctx, fmt.Sprintf("%s-%d", key, i)), by, c.Day, c.MealtimeID, dish, c.CookID)
		} else if was != nil && !was.repeats() {
			p, err = v.clear(ctx, by, c.Day, c.MealtimeID)
		}
		if err != nil {
			// All or nothing: half a week is worse than none.
			for _, p := range done {
				err = errors.Join(err, p.back(ctx, by))
			}
			return nil, err
		}
		if p != nil {
			done = append(done, p)
		}
	}
	if len(done) == 0 {
		return nothing, nil
	}
	return m.takeBack(done...), nil
}

// CloseMeals ticks the meals whose day is over, so that they are not overdue in OpenTodo.
func (m *Home) CloseMeals(ctx context.Context, open *opentodo.Client) error {
	var lists Lists
	if err := m.Store.Lists(ctx, &lists); err != nil || lists.Meals == "" {
		return err
	}
	defer m.locks.lock(mealLock)()
	return m.closeDays(ctx, open, lists.Meals, func(opentodo.Task, string) map[string]any {
		return map[string]any{"completed_at": m.Now().UnixMilli()}
	})
}

// closeDays changes the tasks of a project whose day is over, as anyone who can read it. A nil change is none.
func (m *Home) closeDays(ctx context.Context, open *opentodo.Client, projectID string, change func(t opentodo.Task, today string) map[string]any) error {
	people, err := m.Store.Tokens(ctx, m.Now())
	if err != nil {
		return err
	}
	for _, p := range people {
		c := open.WithToken(p.Token)
		tasks, err := c.Tasks(ctx, projectID)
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
			if patch := change(t, today); patch != nil {
				_, err := c.PatchTask(ctx, t.ID, patch)
				errs = append(errs, err)
			}
		}
		return errors.Join(errs...)
	}
	return nil
}
