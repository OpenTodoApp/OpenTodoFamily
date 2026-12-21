package household

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/mealie"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// MealieUse is what the home uses its Mealie for, as every device needs to know it.
type MealieUse struct {
	// Plan says that the meal plan comes from Mealie.
	Plan bool `json:"plan"`
	// List is the name of the Mealie list that ingredients go to, or empty for the home's own Shopping.
	List string `json:"list,omitempty"`
}

// fromMealie is the description of a meal that Mealie's plan brought. It is how such a meal is known, in OpenTodo too.
const fromMealie = "From Mealie's meal plan."

func isFromMealie(t opentodo.Task) bool {
	return strings.HasPrefix(strings.TrimSpace(t.Description), fromMealie)
}

// mealieLine is the last line of a recipe from Mealie: its page there. Its slug is how a second import knows it.
var mealieLine = regexp.MustCompile(`(?m)^Mealie: (\S+)/g/[^/\s]+/r/([^/\s]+)\s*$`)

var errMealie = &Refusal{"mealie", "This meal is planned in Mealie, and is changed there."}

// MayMealie says whether someone may connect the home to Mealie and choose what it is used for: a home setting, as the
// look of the home.
func (m *Home) MayMealie(ctx context.Context, by Actor) error {
	if by.Shared {
		return errNotYours
	}
	_, err := m.allowed(ctx, by, mayPeople)
	return err
}

// Skipped is a recipe that an import left out: its name is the home's already ("name"), or it came before ("known").
type Skipped struct {
	Name string `json:"name"`
	Why  string `json:"why"`
}

// Imported says what an import did. Stopped says that Mealie stopped answering before the end.
type Imported struct {
	Added   int       `json:"added"`
	Skipped []Skipped `json:"skipped"`
	Stopped bool      `json:"stopped"`
}

// steps writes Mealie's instructions as numbered lines, a step's title at its start.
func steps(r *mealie.Recipe) string {
	lines := []string{}
	for _, s := range r.Instructions {
		text := strings.Join(strings.Fields(s.Text), " ")
		if title := strings.Join(strings.Fields(s.Title), " "); title != "" {
			text = strings.TrimSpace(title + ": " + text)
		}
		if text != "" {
			lines = append(lines, fmt.Sprintf("%d. %s", len(lines)+1, text))
		}
	}
	return strings.Join(lines, "\n")
}

// ImportMealie copies the recipes of Mealie that the home does not have into notes, and leaves every note that is
// there as it is. The undo removes exactly the notes it made.
func (m *Home) ImportMealie(ctx context.Context, by Actor, key string, c *mealie.Client) (Imported, Undo, error) {
	done := Imported{Skipped: []Skipped{}}
	if err := m.MayMealie(ctx, by); err != nil {
		return done, nil, err
	}
	defer m.locks.lock(recipesLock)()
	v, err := m.meals(ctx, by)
	if err != nil {
		return done, nil, err
	}
	me, err := c.Self(ctx)
	if err != nil {
		return done, nil, err
	}
	list, err := c.Recipes(ctx)
	if err != nil {
		return done, nil, err
	}
	// What came before is known by its link.
	notes, err := by.Caller.Notes(ctx)
	if err != nil {
		return done, nil, err
	}
	known := map[string]bool{}
	for _, n := range notes {
		if n.ProjectID != v.lists.Meals {
			continue
		}
		for _, line := range mealieLine.FindAllStringSubmatch(n.Text(), -1) {
			known[line[2]] = true
		}
	}
	names := map[string]bool{}
	for _, r := range v.Recipes {
		names[strings.ToLower(r.Name)] = true
	}
	var made []string
	undo := func(ctx context.Context, by Actor) error {
		defer m.locks.lock(recipesLock)()
		var errs []error
		for _, id := range made {
			if err := by.Caller.DeleteNote(ctx, id); !opentodo.IsStatus(err, 404) {
				errs = append(errs, err)
			}
		}
		return errors.Join(errs...)
	}
	w := say(v.lists.Lang)
	for _, l := range list {
		in, err := RecipeInput{Name: l.Name}.clean()
		switch {
		case err != nil:
			continue
		case known[l.Slug]:
			done.Skipped = append(done.Skipped, Skipped{in.Name, "known"})
			continue
		case names[strings.ToLower(in.Name)]:
			done.Skipped = append(done.Skipped, Skipped{in.Name, "name"})
			continue
		}
		r, err := c.Recipe(ctx, l.Slug)
		if err != nil {
			if errors.Is(err, mealie.ErrUnreachable) && len(made) > 0 {
				done.Stopped = true
				break
			}
			return done, undo, err
		}
		for _, i := range r.Ingredients {
			in.Ingredients = append(in.Ingredients, cmp.Or(strings.TrimSpace(i.Display), strings.TrimSpace(i.Note)))
		}
		in.Text = steps(r)
		if in, err = in.clean(); err != nil {
			continue
		}
		text := recipeText{start: -1}.with(in, w) + "\n\nMealie: " + c.RecipeURL(me.GroupSlug, r.Slug)
		note, err := by.Caller.CreateNote(opentodo.WithKey(ctx, key+"-"+l.ID), map[string]any{"project_id": v.lists.Meals, "title": in.Name, "description": text})
		if err != nil {
			if len(made) == 0 {
				return done, nil, gone(err)
			}
			done.Stopped = true
			break
		}
		made = append(made, note.ID)
		names[strings.ToLower(in.Name)] = true
		done.Added++
	}
	if len(made) == 0 {
		return done, nothing, nil
	}
	return done, undo, nil
}

// mealtimeOf is the home's mealtime for one of Mealie's: the section of that name in any of the app's languages. A home
// without mealtimes plans dinners only. ok is false when the home does not plan that meal.
func mealtimeOf(mealtimes []Section, entryType string) (id string, ok bool) {
	which := slices.Index([]string{"breakfast", "lunch", "dinner"}, entryType)
	if which < 0 {
		return "", false
	}
	if len(mealtimes) == 0 {
		return "", entryType == "dinner"
	}
	for _, s := range mealtimes {
		for _, w := range languages {
			if same(s.Name, w.mealtimes[which]) {
				return s.ID, true
			}
		}
	}
	return "", false
}

// PlanWindow is the days that Mealie's plan is read for: today to the end of the fourth week from now.
func PlanWindow(now time.Time) (from, to string) {
	monday := now.AddDate(0, 0, -((int(now.Weekday()) + 6) % 7))
	return now.Format(time.DateOnly), monday.AddDate(0, 0, 4*7+6).Format(time.DateOnly)
}

// FollowMealie makes the meals of the window what Mealie plans, as the first person whose token can. It gives how many
// of Mealie's entries were left out, as the home does not plan that meal or has one dish there already.
func (m *Home) FollowMealie(ctx context.Context, open *opentodo.Client, c *mealie.Client) (leftOut int, err error) {
	people, err := m.Store.Tokens(ctx, m.Now())
	if err != nil {
		return 0, err
	}
	from, to := PlanWindow(m.Now())
	entries, err := c.MealPlan(ctx, from, to)
	if err != nil {
		return 0, err
	}
	defer m.locks.lock(mealLock)()
	for _, p := range people {
		by := Actor{ID: p.ID, Caller: open.WithToken(p.Token)}
		v, err := m.meals(ctx, by)
		if opentodo.IsStatus(err, 401) || errors.Is(err, ErrGone) {
			continue // someone who is out, or whose sign-in ended
		}
		if err != nil {
			return 0, err
		}
		return v.follow(ctx, by, entries, from, to)
	}
	return 0, nil
}

type mealSlot struct{ day, mealtimeID string }

func (v *view) follow(ctx context.Context, by Actor, entries []mealie.PlanEntry, from, to string) (leftOut int, err error) {
	slices.SortStableFunc(entries, func(a, b mealie.PlanEntry) int {
		return cmp.Or(cmp.Compare(a.Date, b.Date), cmp.Compare(a.Position, b.Position), cmp.Compare(a.ID, b.ID))
	})
	want := map[mealSlot]string{}
	for _, e := range entries {
		id, ok := mealtimeOf(v.Mealtimes, e.Type)
		at := mealSlot{e.Date, id}
		if _, twice := want[at]; !ok || twice || e.Dish() == "" || e.Date < from || e.Date > to {
			leftOut++
			continue
		}
		want[at] = tidy(e.Dish())
	}
	var errs []error
	for _, t := range v.src.meals {
		day := dayOf(&t)
		if t.DeletedAt != nil || t.CompletedAt != nil || t.ParentID != "" || !isFromMealie(t) || day < from || day > to {
			continue
		}
		at := mealSlot{day, sectionOf(v.Mealtimes, t)}
		dish, ok := want[at]
		switch {
		case !ok:
			errs = append(errs, gone(by.Caller.DeleteTask(ctx, t.ID))) // removed in Mealie, or a second one
		case strings.TrimSpace(t.Title) != dish:
			_, err := by.Caller.PatchTask(ctx, t.ID, map[string]any{"title": dish})
			errs = append(errs, gone(err))
		}
		delete(want, at)
	}
	for at, dish := range want {
		properties := map[string]any{"title": dish, "description": fromMealie, "assignee_id": nil, "fields": map[string]any{v.lists.Cook: nil}}
		if was := v.meal(at.day, at.mealtimeID); was != nil && !was.repeats() && was.task.CompletedAt == nil {
			_, err := by.Caller.PatchTask(ctx, was.task.ID, properties) // one dish for a meal: Mealie's
			errs = append(errs, gone(err))
			continue
		}
		properties["project_id"], properties["section_id"], properties["due"] = v.lists.Meals, orNull(at.mealtimeID), opentodo.Due{Date: at.day}
		_, err := by.Caller.CreateTask(ctx, properties)
		errs = append(errs, gone(err))
	}
	return leftOut, errors.Join(errs...)
}
