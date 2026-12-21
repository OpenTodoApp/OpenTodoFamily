package household

import (
	"fmt"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/mealie"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/mealie/mealietest"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

func TestMealtimeOf(t *testing.T) {
	home := []Section{{ID: "b", Name: "Colazione"}, {ID: "d", Name: " cena "}}
	for entry, want := range map[string]string{"breakfast": "b", "dinner": "d", "lunch": "none", "snack": "none", "side": "none"} {
		got, ok := mealtimeOf(home, entry)
		if !ok {
			got = "none"
		}
		if got != want {
			t.Errorf("%s: %s, want %s", entry, got, want)
		}
	}
	if id, ok := mealtimeOf(nil, "dinner"); !ok || id != "" {
		t.Error("a home of dinners only has no dinner")
	}
	if _, ok := mealtimeOf(nil, "lunch"); ok {
		t.Error("a home of dinners only has lunch")
	}
}

func TestPlanWindow(t *testing.T) {
	wednesday := time.Date(2026, 12, 23, 20, 0, 0, 0, time.UTC)
	if from, to := PlanWindow(wednesday); from != "2026-12-23" || to != "2027-01-24" {
		t.Error(from, to)
	}
	sunday := time.Date(2026, 12, 27, 8, 0, 0, 0, time.UTC)
	if _, to := PlanWindow(sunday); to != "2027-01-24" {
		t.Error(to)
	}
}

func TestImportMealie(t *testing.T) {
	f := setUp(t)
	m := mealietest.Start(t)
	m.Recipes = []mealietest.Recipe{
		{Name: "Baked pasta", Slug: "baked-pasta", Ingredients: []string{"400 g pasta", "2 cans of tomatoes"}, Steps: []string{"Boil the pasta.", "Oven|Bake 20 minutes."}},
		{Name: "Lentil soup", Slug: "lentil-soup", Ingredients: []string{"200 g lentils"}},
		{Name: "Cake", Slug: "cake", Ingredients: []string{"flour"}},
	}
	c := mealie.New(m.URL(), mealietest.Key)
	f.must(f.home.AddRecipe(ctx, f.ari, f.key(), RecipeInput{Name: "cake", Ingredients: []string{"grandma's flour"}}))
	recipes := func() string {
		t.Helper()
		all := []string{}
		for _, r := range f.read().Recipes {
			all = append(all, fmt.Sprintf("%s %v %q", r.Name, r.Ingredients, r.Text))
		}
		return strings.Join(all, "; ")
	}
	link := m.URL().String() + "/g/home/r/"

	_, _, err := f.home.ImportMealie(ctx, Actor{ID: f.ari.ID, Caller: f.ari.Caller, Shared: true}, f.key(), c)
	f.refuses(errNotYours, err)

	done, undo, err := f.home.ImportMealie(ctx, f.ari, f.key(), c)
	f.ok(err)
	if done.Added != 2 || done.Stopped || !slices.Equal(done.Skipped, []Skipped{{"Cake", "name"}}) {
		t.Errorf("%+v", done)
	}
	want := `Baked pasta [400 g pasta 2 cans of tomatoes] "1. Boil the pasta.\n2. Oven: Bake 20 minutes.\n\nMealie: ` + link + `baked-pasta"; ` +
		`cake [grandma's flour] ""; Lentil soup [200 g lentils] "Mealie: ` + link + `lentil-soup"`
	if got := recipes(); got != want {
		t.Errorf("recipes:\n%s\nwant:\n%s", got, want)
	}

	// Again: only what is not here comes. What was deleted here comes back: OpenTodo does not list its trash.
	m.Lock()
	m.Recipes = append(m.Recipes, mealietest.Recipe{Name: "Risotto", Slug: "risotto", Ingredients: []string{"rice"}})
	m.Unlock()
	soup := slices.IndexFunc(f.read().Recipes, func(r Recipe) bool { return r.Name == "Lentil soup" })
	f.must(f.home.RemoveRecipe(ctx, f.sam, f.read().Recipes[soup].ID))
	again, undoAgain, err := f.home.ImportMealie(ctx, f.ari, f.key(), c)
	f.ok(err)
	if again.Added != 2 || len(again.Skipped) != 2 {
		t.Errorf("%+v", again)
	}
	f.ok(undoAgain(ctx, f.ari))
	f.ok(undo(ctx, f.ari))
	if got := recipes(); got != `cake [grandma's flour] ""` {
		t.Errorf("after undo: %s", got)
	}

	// Mealie stops halfway: what came is whole, and the rest comes next time.
	m.FailAfter(3) // self, the list, one recipe, then nothing
	half, _, err := f.home.ImportMealie(ctx, f.ari, f.key(), c)
	f.ok(err)
	if half.Added != 1 || !half.Stopped {
		t.Errorf("%+v", half)
	}
	m.FailAfter(-1)
	if _, _, err := f.home.ImportMealie(ctx, f.ari, f.key(), mealie.New(m.URL(), "wrong")); !errorsIs(err, mealie.ErrRefused) {
		t.Errorf("a wrong key: %v", err)
	}
}

// wantPlanned is wantMeals in any order: two meals of a day come in the order of their mealtimes' ids.
func (f *fixture) wantPlanned(want ...string) {
	f.Helper()
	got := strings.Split(f.meals(), ", ")
	slices.Sort(got)
	slices.Sort(want)
	if !slices.Equal(got, want) {
		f.Errorf("meals: %v, want %v", got, want)
	}
}

func errorsIs(err, target error) bool {
	return err != nil && strings.Contains(err.Error(), target.Error())
}

func TestFollowMealie(t *testing.T) {
	f := setUp(t)
	m := mealietest.Start(t)
	m.Recipes = []mealietest.Recipe{{Name: "Baked pasta", Slug: "baked-pasta"}}
	m.Plan = []mealietest.Entry{
		{Date: day(1), Type: "dinner", Recipe: "baked-pasta"},
		{Date: day(1), Type: "dinner", Title: "Second dinner"},
		{Date: day(1), Type: "snack", Title: "Fruit"},
		{Date: day(2), Type: "lunch", Title: "Takeaway"},
	}
	c := mealie.New(m.URL(), mealietest.Key)
	dinner, lunch := f.mealtime("Dinner"), f.mealtime("Lunch")
	f.must(f.home.SetMeal(ctx, f.sam, f.key(), day(1), dinner, "Soup", &f.bo))
	f.must(f.home.SetMeal(ctx, f.sam, f.key(), day(3), dinner, "Rice", nil))
	f.ok(f.home.Store.SetMealie(ctx, &store.Mealie{Address: m.URL().String(), Key: mealietest.Key, Plan: true}))

	leftOut, err := f.home.FollowMealie(ctx, f.ot.Client, c)
	f.ok(err)
	if leftOut != 2 {
		t.Errorf("left out %d", leftOut)
	}
	f.wantPlanned(day(1)+" Dinner Baked pasta anyone", day(2)+" Lunch Takeaway anyone", day(3)+" Dinner Rice anyone")
	h := f.read()
	if h.Mealie == nil || !h.Mealie.Plan {
		t.Errorf("%+v", h.Mealie)
	}
	for _, d := range h.Meals {
		if d.Mealie != (d.Dish != "Rice") {
			t.Errorf("%s from Mealie: %v", d.Dish, d.Mealie)
		}
	}
	var task opentodo.Task
	i := slices.IndexFunc(h.Meals, func(d Meal) bool { return d.Day == day(2) && d.MealtimeID == lunch })
	f.ot.Get(t, f.ot.Sam, "/tasks/"+h.Meals[i].task.ID, &task)
	if task.Description != fromMealie {
		t.Errorf("%q", task.Description)
	}

	// Changed here: refused alone, left alone with a week; free meals are the home's.
	_, err = f.home.SetMeal(ctx, f.ari, f.key(), day(1), dinner, "Pizza", nil)
	f.refuses(errMealie, err)
	_, err = f.home.RemoveMeal(ctx, f.ari, day(2), lunch)
	f.refuses(errMealie, err)
	f.must(f.home.SetMeals(ctx, f.ari, f.key(), []MealChange{
		{Day: day(1), MealtimeID: dinner, Was: "Baked pasta"}, {Day: day(3), MealtimeID: dinner, Was: "Rice"}, {Day: day(2), MealtimeID: dinner, Dish: "Baked pasta"},
	}))
	f.wantPlanned(day(1)+" Dinner Baked pasta anyone", day(2)+" Lunch Takeaway anyone", day(2)+" Dinner Baked pasta anyone")

	// Changed in Mealie: followed, twice without a second meal.
	m.Lock()
	m.Plan = []mealietest.Entry{{Date: day(1), Type: "dinner", Title: "Pizza"}}
	m.Unlock()
	for range 2 {
		_, err = f.home.FollowMealie(ctx, f.ot.Client, c)
		f.ok(err)
	}
	f.wantPlanned(day(1)+" Dinner Pizza anyone", day(2)+" Dinner Baked pasta anyone")

	// Mealie does not answer: everything stays.
	m.FailAfter(0)
	_, err = f.home.FollowMealie(ctx, f.ot.Client, c)
	if !errorsIs(err, mealie.ErrUnreachable) {
		t.Errorf("%v", err)
	}
	f.wantPlanned(day(1)+" Dinner Pizza anyone", day(2)+" Dinner Baked pasta anyone")

	// Switched off: the meals are the home's again.
	f.ok(f.home.Store.SetMealie(ctx, &store.Mealie{Address: m.URL().String(), Key: mealietest.Key}))
	f.must(f.home.SetMeal(ctx, f.ari, f.key(), day(1), dinner, "Soup", nil))
	f.wantPlanned(day(1)+" Dinner Soup anyone", day(2)+" Dinner Baked pasta anyone")
}
