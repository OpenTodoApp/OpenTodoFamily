package household

import (
	"fmt"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

func TestManyMeals(t *testing.T) {
	f := setUp(t)
	h, today := f.home, day(0)
	var lists Lists
	f.ok(h.Store.Lists(ctx, &lists))
	lunch, dinner := f.mealtime("Lunch"), f.mealtime("Dinner")
	has := func(want ...string) {
		t.Helper()
		got := strings.Split(f.meals(), ", ")
		slices.Sort(got)
		slices.Sort(want)
		if !slices.Equal(got, want) {
			t.Errorf("meals: %q, want %q", got, want)
		}
	}
	f.must(h.SetMeal(ctx, f.ari, f.key(), today, lunch, "Rice", &f.bo))
	f.must(h.SetMeal(ctx, f.ari, f.key(), today, dinner, "Soup", nil))
	f.must(h.SetMeal(ctx, f.ari, f.key(), day(2), dinner, "Pasta", &f.sam.ID))

	// Two days change places, and back.
	undo := f.must(h.SetMeals(ctx, f.sam, f.key(), []MealChange{
		{today, lunch, "Rice", "", nil}, {day(2), lunch, "", "Rice", &f.bo},
		{today, dinner, "Soup", "Pasta", &f.sam.ID}, {day(2), dinner, "Pasta", "Soup", nil},
	}))
	has(today+" Dinner Pasta Sam", day(2)+" Dinner Soup anyone", day(2)+" Lunch Rice Bo")
	f.ok(undo(ctx, f.sam))
	before := []string{today + " Dinner Soup anyone", today + " Lunch Rice Bo", day(2) + " Dinner Pasta Sam"}
	has(before...)

	// Somebody chose another dinner while the day was cleared: it stays, also when that is undone after a third.
	clearing := []MealChange{{today, lunch, "Rice", "", nil}, {today, dinner, "Soup", "", nil}}
	f.must(h.SetMeal(ctx, f.ari, f.key(), today, dinner, "Salad", nil))
	undo = f.must(h.SetMeals(ctx, f.sam, f.key(), clearing))
	has(today+" Dinner Salad anyone", day(2)+" Dinner Pasta Sam")
	f.ok(undo(ctx, f.sam))
	has(today+" Dinner Salad anyone", today+" Lunch Rice Bo", day(2)+" Dinner Pasta Sam")
	f.refuses(errTaken, undo(ctx, f.sam))

	// What repeats stays; a cook who has left is nobody.
	f.ot.Post(t, f.ot.Ari, "/tasks", map[string]any{"title": "Pizza", "project_id": lists.Meals, "section_id": dinner, "due": opentodo.Due{Date: day(4)}, "recurrence": "every 7 days"}, nil)
	left := "somebody"
	f.must(h.SetMeals(ctx, f.sam, f.key(), []MealChange{{day(4), dinner, "Pizza", "", nil}, {day(5), dinner, "", " Leek  pie ", &left}}))
	has(today+" Dinner Salad anyone", today+" Lunch Rice Bo", day(2)+" Dinner Pasta Sam", day(4)+" Dinner Pizza anyone", day(5)+" Dinner Leek pie anyone")

	// All or nothing.
	_, err := h.SetMeals(ctx, f.sam, f.key(), []MealChange{{today, lunch, "Rice", "", nil}, {today, "gone", "", "Soup", nil}})
	f.refuses(errMissing, err)
	_, err = h.SetMeals(ctx, f.sam, f.key(), nil)
	f.refuses(errMissing, err)
	has(today+" Dinner Salad anyone", today+" Lunch Rice Bo", day(2)+" Dinner Pasta Sam", day(4)+" Dinner Pizza anyone", day(5)+" Dinner Leek pie anyone")
}

func TestWeekOfMeals(t *testing.T) {
	f := setUp(t)
	h, dinner := f.home, f.mealtime("Dinner")
	for i := range 9 {
		f.must(h.SetMeal(ctx, f.ari, f.key(), day(i), dinner, []string{"Soup", "Rice"}[i%2], nil))
	}
	h.Now = func() time.Time { return time.Now().AddDate(0, 0, 60) }
	f.ok(h.CloseMeals(ctx, f.ot.Client))
	week, err := h.WeekOfMeals(ctx, f.sam, day(1))
	f.ok(err)
	got := []string{}
	for _, d := range week {
		got = append(got, d.Day+" "+d.Dish)
	}
	want := []string{}
	for i := 7; i >= 1; i-- {
		want = append(want, fmt.Sprintf("%s %s", day(i), []string{"Soup", "Rice"}[i%2]))
	}
	if !slices.Equal(got, want) {
		t.Errorf("the week: %v, want %v", got, want)
	}
	if n := len(f.read().Meals); n != 2 {
		t.Errorf("the household has %d old meals, want the last of each dish", n)
	}
	_, err = h.WeekOfMeals(ctx, f.ari, "last week")
	f.refuses(errMissing, err)
	if _, err := h.WeekOfMeals(ctx, Actor{ID: f.ot.Kai.ID, Caller: f.ot.Kai.Session}, day(1)); err == nil {
		t.Error("someone from outside got the week")
	}
}
