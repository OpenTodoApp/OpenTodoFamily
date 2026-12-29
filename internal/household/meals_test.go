package household

import (
	"errors"
	"fmt"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// meals says in one line what is planned from today on.
func (f *fixture) meals() string {
	f.Helper()
	h, list := f.read(), []string{}
	for _, d := range slices.Backward(h.Meals) {
		if d.Day >= day(0) {
			at := "-"
			for _, m := range h.Mealtimes {
				if m.ID == d.MealtimeID {
					at = m.Name
				}
			}
			list = append(list, fmt.Sprintf("%s %s %s %s", d.Day, at, d.Dish, f.who(d.CookID)))
		}
	}
	return strings.Join(list, ", ")
}

// mealtime is the id of a meal of the home, by its name.
func (f *fixture) mealtime(name string) string {
	f.Helper()
	for _, m := range f.read().Mealtimes {
		if m.Name == name {
			return m.ID
		}
	}
	f.Fatalf("no meal %s", name)
	return ""
}

func (f *fixture) mealtimes() string {
	f.Helper()
	all := []string{}
	for _, m := range f.read().Mealtimes {
		all = append(all, m.Name)
	}
	return strings.Join(all, " ")
}

func (f *fixture) wantMeals(want ...string) {
	f.Helper()
	if got := f.meals(); got != strings.Join(want, ", ") {
		f.Errorf("meals: %s, want %v", got, want)
	}
}

func (f *fixture) refuses(want error, err error) {
	f.Helper()
	if !errors.Is(err, want) {
		f.Errorf("got %v, want %v", err, want)
	}
}

func TestMeal(t *testing.T) {
	f := setUp(t)
	h, today := f.home, day(0)
	var lists Lists
	f.ok(h.Store.Lists(ctx, &lists))
	dinner := f.mealtime("Dinner")
	set := func(by Actor, day, dish string, cook *string) Undo {
		t.Helper()
		return f.must(h.SetMeal(ctx, by, f.key(), day, dinner, dish, cook))
	}

	first := set(f.ari, today, " Baked  pasta ", nil)
	f.wantMeals(today + " Dinner Baked pasta anyone")
	set(f.sam, today, "Baked pasta", &f.bo)
	f.wantMeals(today + " Dinner Baked pasta Bo")
	f.refuses(errTaken, first(ctx, f.ari)) // Sam has changed it since
	second := set(f.ari, today, "Soup", &f.sam.ID)
	f.wantMeals(today + " Dinner Soup Sam")
	f.ok(second(ctx, f.ari))
	f.wantMeals(today + " Dinner Baked pasta Bo")
	back := f.must(h.RemoveMeal(ctx, f.sam, today, dinner))
	f.wantMeals()
	f.ok(back(ctx, f.sam))
	f.wantMeals(today + " Dinner Baked pasta Bo")

	// A new name is on the meals to come too.
	f.must(h.ChangePerson(ctx, f.ari, f.bo, PersonInput{Name: "Bobbie"}))
	f.wantMeals(today + " Dinner Baked pasta Bobbie")

	var wg sync.WaitGroup
	for i, by := range []Actor{f.ari, f.sam, f.ari, f.sam} {
		wg.Go(func() {
			if _, err := h.SetMeal(ctx, by, f.key(), day(1), dinner, fmt.Sprint("Dish ", i), nil); err != nil {
				t.Error(err)
			}
		})
	}
	wg.Wait()
	tasks, err := f.ari.Caller.Tasks(ctx, lists.Meals)
	f.ok(err)
	if n := len(slices.DeleteFunc(tasks, func(t opentodo.Task) bool { return t.DeletedAt != nil || t.Due.Date != day(1) })); n != 1 {
		t.Errorf("%d meals on one evening", n)
	}
	f.must(h.RemoveMeal(ctx, f.ari, day(1), dinner))

	// Written in OpenTodo, once and every week. The week's own comes before what repeats, and leaves it in peace.
	f.ot.Post(t, f.ot.Ari, "/tasks", map[string]any{"title": "Pizza", "project_id": lists.Meals, "section_id": dinner, "due": opentodo.Due{Date: day(2)}, "recurrence": "every 7 days", "assignee_id": f.ari.ID}, nil)
	f.ot.Post(t, f.ot.Ari, "/tasks", map[string]any{"title": "Rice", "project_id": lists.Meals, "section_id": dinner, "due": opentodo.Due{Date: day(3)}}, nil)
	f.wantMeals(today+" Dinner Baked pasta Bobbie", day(2)+" Dinner Pizza Ari", day(3)+" Dinner Rice anyone")
	_, err = h.RemoveMeal(ctx, f.ari, day(2), dinner)
	f.refuses(errRepeats, err)
	undo := set(f.ari, day(2), "Salad", nil)
	f.wantMeals(today+" Dinner Baked pasta Bobbie", day(2)+" Dinner Salad anyone", day(3)+" Dinner Rice anyone")
	f.ok(undo(ctx, f.ari))
	f.wantMeals(today+" Dinner Baked pasta Bobbie", day(2)+" Dinner Pizza Ari", day(3)+" Dinner Rice anyone")

	_, err = h.SetMeal(ctx, f.ari, f.key(), today, dinner, " ", nil)
	f.refuses(errEmpty, err)
	_, err = h.SetMeal(ctx, f.ari, f.key(), "someday", dinner, "Soup", nil)
	f.refuses(errMissing, err)

	// Days go by.
	h.Now = func() time.Time { return time.Now().AddDate(0, 0, 3) }
	f.ok(h.CloseMeals(ctx, f.ot.Client))
	tasks, err = f.ari.Caller.Tasks(ctx, lists.Meals)
	f.ok(err)
	for _, task := range tasks {
		if task.DeletedAt == nil && task.CompletedAt == nil && task.Due.Date < day(3) {
			t.Errorf("%s of %s is overdue in OpenTodo", task.Title, task.Due.Date)
		}
	}
	h.Now = func() time.Time { return time.Now().AddDate(0, 0, 30) }
	f.must(h.SetMeal(ctx, f.ari, f.key(), day(29), dinner, "baked pasta", nil))
	past := []string{}
	for _, d := range f.read().Meals {
		past = append(past, d.Day+" "+d.Dish)
	}
	want := []string{day(29) + " baked pasta", day(9) + " Pizza", day(3) + " Rice"}
	if !slices.Equal(past, want) {
		t.Errorf("of older ones only the last of each dish: %v, want %v", past, want)
	}
	for _, l := range f.read().Lists {
		t.Errorf("%s is no list of things", l.Name)
	}
}

func TestMealtimes(t *testing.T) {
	f := setUp(t)
	h, today := f.home, day(0)
	var lists Lists
	f.ok(h.Store.Lists(ctx, &lists))
	names := func(want string) {
		t.Helper()
		if got := f.mealtimes(); got != want {
			t.Errorf("meals %q, want %q", got, want)
		}
	}
	names("Breakfast Lunch Dinner")
	lunch, dinner := f.mealtime("Lunch"), f.mealtime("Dinner")

	// Each has its own dish, cook and Undo.
	f.must(h.SetMeal(ctx, f.ari, f.key(), today, lunch, "Soup", &f.bo))
	undo := f.must(h.SetMeal(ctx, f.sam, f.key(), today, dinner, "Soup", nil))
	f.must(h.SetMeal(ctx, f.ari, f.key(), today, lunch, "Rice", &f.bo))
	has := func(want ...string) {
		t.Helper()
		got := strings.Split(f.meals(), ", ")
		slices.Sort(got)
		if !slices.Equal(got, want) {
			t.Errorf("meals: %q, want %q", got, want)
		}
	}
	has(today+" Dinner Soup anyone", today+" Lunch Rice Bo")
	f.ok(undo(ctx, f.sam))
	has(today + " Lunch Rice Bo")

	// The home's own, also written in OpenTodo.
	f.must(h.AddSection(ctx, f.ari, f.key(), mealtimes, "Snack"))
	names("Breakfast Lunch Dinner Snack")
	_, err := h.AddSection(ctx, f.sam, f.key(), mealtimes, "snack")
	f.refuses(errNameTaken, err)
	snack := f.mealtime("Snack")
	f.must(h.OrderSections(ctx, f.sam, mealtimes, []string{f.mealtime("Breakfast"), lunch, snack, dinner}))
	f.must(h.RenameSection(ctx, f.sam, mealtimes, lunch, "Packed lunch"))
	names("Breakfast Packed lunch Snack Dinner")
	f.ot.Post(t, f.ot.Ari, "/tasks", map[string]any{"title": "Apple", "project_id": lists.Meals, "section_id": snack, "due": opentodo.Due{Date: today}}, nil)
	f.ot.Post(t, f.ot.Ari, "/tasks", map[string]any{"title": "Cake", "project_id": lists.Meals, "due": opentodo.Due{Date: today}}, nil)
	has(today+" - Cake anyone", today+" Packed lunch Rice Bo", today+" Snack Apple anyone")

	// Removed, what was planned for it stays, and comes back with it.
	f.must(h.RemoveMeal(ctx, f.sam, today, ""))
	back := f.must(h.RemoveSection(ctx, f.ari, mealtimes, lunch))
	names("Breakfast Snack Dinner")
	has(today+" - Rice Bo", today+" Snack Apple anyone")
	_, err = h.SetMeal(ctx, f.ari, f.key(), day(1), lunch, "Soup", nil)
	f.refuses(errMissing, err)
	f.ok(back(ctx, f.ari))
	has(today+" Packed lunch Rice Bo", today+" Snack Apple anyone")

	// Every one removed, the home plans one thing a day. They do not come back by themselves.
	for _, m := range f.read().Mealtimes {
		f.must(h.RemoveSection(ctx, f.ari, mealtimes, m.ID))
	}
	f.must(h.SetMeal(ctx, f.ari, f.key(), day(1), "", "Soup", nil))
	f.ok(h.Renew(ctx, f.ot.Ari.Session, f.ot.WorkspaceID))
	names("")
}

func TestRecipes(t *testing.T) {
	f := setUp(t)
	h := f.home
	var lists Lists
	f.ok(h.Store.Lists(ctx, &lists))
	dinner := f.mealtime("Dinner")
	names := func() string {
		t.Helper()
		all := []string{}
		for _, r := range f.read().Recipes {
			all = append(all, fmt.Sprintf("%s %v %q", r.Name, r.Ingredients, r.Text))
		}
		return strings.Join(all, "; ")
	}
	want := func(want string) {
		t.Helper()
		if got := names(); got != want {
			t.Errorf("recipes: %s\nwant: %s", got, want)
		}
	}
	added := f.must(h.AddRecipe(ctx, f.ari, f.key(), RecipeInput{Name: "Pasta", Ingredients: []string{"400 g pasta", " ", "cheese"}, Text: "Boil.\nBake."}))
	want(`Pasta [400 g pasta cheese] "Boil.\nBake."`)
	id := f.read().Recipes[0].ID
	var note opentodo.Note
	f.ot.Get(t, f.ot.Sam, "/notes/"+id, &note)
	if note.Description != "## Ingredients\n\n- 400 g pasta\n- cheese\n\n## Method\n\nBoil.\nBake." {
		t.Errorf("%q", note.Description)
	}
	_, err := h.AddRecipe(ctx, f.sam, f.key(), RecipeInput{Name: "pasta"})
	f.refuses(errNameTaken, err)

	// A better name is on the meals too, also on one of several dishes, and Undo takes it back there.
	f.must(h.SetMeal(ctx, f.sam, f.key(), day(2), dinner, "Salad + pasta", nil))
	toBaked := f.must(h.ChangeRecipe(ctx, f.sam, id, RecipeInput{Name: "Baked pasta", Ingredients: []string{"400 g pasta", "cheese"}, Text: "Boil.\nBake."}))
	f.wantMeals(day(2) + " Dinner Salad + Baked pasta anyone")
	f.ok(toBaked(ctx, f.sam))
	f.wantMeals(day(2) + " Dinner Salad + Pasta anyone")
	f.must(h.RemoveMeal(ctx, f.sam, day(2), dinner))

	// A better name is on the meals too, also on those of before.
	f.must(h.SetMeal(ctx, f.sam, f.key(), day(1), dinner, "Pasta", nil))
	f.must(h.SetMeal(ctx, f.sam, f.key(), day(-3), dinner, "pasta", nil))
	renamed := f.must(h.ChangeRecipe(ctx, f.sam, id, RecipeInput{Name: "Baked pasta", Ingredients: []string{"500 g pasta"}, Text: "Boil.\nBake."}))
	want(`Baked pasta [500 g pasta] "Boil.\nBake."`)
	for _, d := range f.read().Meals {
		if d.Dish != "Baked pasta" {
			t.Errorf("%+v", d)
		}
	}
	f.ok(renamed(ctx, f.sam))
	want(`Pasta [400 g pasta cheese] "Boil.\nBake."`)
	f.wantMeals(day(1) + " Dinner Pasta anyone")

	// Undo does not take back what someone wrote since.
	changed := f.must(h.ChangeRecipe(ctx, f.sam, id, RecipeInput{Name: "Pasta", Text: "Boil."}))
	_, err = f.ari.Caller.PatchNote(ctx, id, "", map[string]any{"description": "Order pizza."})
	f.ok(err)
	f.refuses(errTaken, changed(ctx, f.sam))
	want(`Pasta [] "Order pizza."`)

	removed := f.must(h.RemoveRecipe(ctx, f.ari, id))
	want("")
	f.wantMeals(day(1) + " Dinner Pasta anyone")
	f.ok(removed(ctx, f.ari))
	f.ok(added(ctx, f.ari))
	want("")

	// Written in OpenTodo, with a line that was added at the end and is in no device's copy yet.
	f.ot.Post(t, f.ot.Ari, "/notes", map[string]any{"title": "Cake", "project_id": lists.Meals, "description": "Grandma's.\n\n- flour\n\nMix."}, &note)
	f.ot.Post(t, f.ot.Ari, "/notes/"+note.ID+"/append", map[string]any{"text": "Less sugar!"}, nil)
	f.ot.Post(t, f.ot.Ari, "/notes", map[string]any{"title": "Private", "description": "- secret"}, nil)
	want(`Cake [flour] "Grandma's.\n\nMix.\n\nLess sugar!"`)
	f.must(h.ChangeRecipe(ctx, f.sam, note.ID, RecipeInput{Name: "Cake", Ingredients: []string{"flour", "eggs"}, Text: "Grandma's.\n\nMix.\n\nLess sugar!"}))
	want(`Cake [flour eggs] "Grandma's.\n\nMix.\n\nLess sugar!"`)
}

// What a home planned before there were mealtimes was dinner.
func TestDinnersBecomeMeals(t *testing.T) {
	f := setUp(t)
	var lists Lists
	f.ok(f.home.Store.Lists(ctx, &lists))
	for _, m := range f.read().Mealtimes {
		f.must(f.home.RemoveSection(ctx, f.ari, mealtimes, m.ID))
	}
	f.ok(f.ot.Ari.Session.PatchProject(ctx, lists.Meals, map[string]any{"name": "Dinner"}))
	f.must(f.home.SetMeal(ctx, f.ari, f.key(), day(-2), "", "Rice", nil))
	f.ok(f.home.CloseMeals(ctx, f.ot.Client))
	f.must(f.home.SetMeal(ctx, f.ari, f.key(), day(1), "", "Soup", &f.bo))
	f.ot.Post(t, f.ot.Ari, "/tasks", map[string]any{"title": "Pizza", "project_id": lists.Meals, "due": opentodo.Due{Date: day(-1)}, "recurrence": "every 7 days"}, nil)
	f.ok(f.home.CloseMeals(ctx, f.ot.Client))
	lists.Mealed = false
	f.ok(f.home.Store.SetLists(ctx, lists))

	f.ok(f.home.Renew(ctx, f.ot.Ari.Session, f.ot.WorkspaceID))
	if got := f.mealtimes(); got != "Breakfast Lunch Dinner" {
		t.Error(got)
	}
	dinner, past := f.mealtime("Dinner"), []string{}
	for _, m := range f.read().Meals {
		if m.MealtimeID != dinner {
			t.Errorf("%s of %s is no dinner", m.Dish, m.Day)
		}
		past = append(past, m.Day+" "+m.Dish)
	}
	if want := []string{day(6) + " Pizza", day(1) + " Soup", day(-1) + " Pizza", day(-2) + " Rice"}; !slices.Equal(past, want) {
		t.Errorf("%v, want %v", past, want)
	}
	projects, err := f.ot.Ari.Session.Projects(ctx)
	f.ok(err)
	if i := slices.IndexFunc(projects, func(p opentodo.Project) bool { return p.ID == lists.Meals }); projects[i].Name != "Meals" {
		t.Error(projects[i].Name)
	}
}

// A home from before meals works without them, and has them once its owner signs in again.
func TestMealComesLater(t *testing.T) {
	f := setUp(t)
	var lists Lists
	f.ok(f.home.Store.Lists(ctx, &lists))
	f.ok(f.ot.Ari.Session.DeleteProject(ctx, lists.Meals))
	lists.Meals, lists.Cook, lists.Mealed = "", "", false
	f.ok(f.home.Store.SetLists(ctx, lists))
	if h := f.read(); !slices.Equal(h.Missing, []string{"meals"}) || h.Meals == nil || h.Recipes == nil {
		t.Errorf("%+v", h)
	}
	_, err := f.home.SetMeal(ctx, f.ari, f.key(), day(0), "", "Soup", nil)
	f.refuses(errNotReady, err)
	f.ok(f.home.CloseMeals(ctx, f.ot.Client))

	f.ok(f.home.Renew(ctx, f.ot.Ari.Session, f.ot.WorkspaceID))
	f.must(f.home.SetMeal(ctx, f.sam, f.key(), day(0), f.mealtime("Dinner"), "Soup", &f.sam.ID))
	f.wantMeals(day(0) + " Dinner Soup Sam")

	// Deleted on purpose, it stays so until someone asks for it.
	f.ok(f.home.Store.Lists(ctx, &lists))
	f.ok(f.ot.Ari.Session.DeleteProject(ctx, lists.Meals))
	f.ok(f.home.Renew(ctx, f.ot.Ari.Session, f.ot.WorkspaceID))
	if h := f.read(); !slices.Equal(h.Missing, []string{"meals"}) {
		t.Errorf("%v", h.Missing)
	}
	f.ok(f.home.Prepare(ctx, f.ot.Ari.Session, f.ot.WorkspaceID, "en", nil))
	if h := f.read(); len(h.Missing) != 0 {
		t.Errorf("%v", h.Missing)
	}
}
