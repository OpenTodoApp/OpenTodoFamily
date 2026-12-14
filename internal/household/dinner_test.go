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

// dinners says in one line what is planned from today on.
func (f *fixture) dinners() string {
	f.Helper()
	h, list := f.read(), []string{}
	for _, d := range slices.Backward(h.Dinners) {
		if d.Day >= day(0) {
			list = append(list, fmt.Sprintf("%s %s %s", d.Day, d.Dish, f.who(d.CookID)))
		}
	}
	return strings.Join(list, ", ")
}

func (f *fixture) wantDinners(want ...string) {
	f.Helper()
	if got := f.dinners(); got != strings.Join(want, ", ") {
		f.Errorf("dinners: %s, want %v", got, want)
	}
}

func (f *fixture) refuses(want error, err error) {
	f.Helper()
	if !errors.Is(err, want) {
		f.Errorf("got %v, want %v", err, want)
	}
}

func TestDinner(t *testing.T) {
	f := setUp(t)
	h, today := f.home, day(0)
	var lists Lists
	f.ok(h.Store.Lists(ctx, &lists))
	set := func(by Actor, day, dish string, cook *string) Undo {
		t.Helper()
		return f.must(h.SetDinner(ctx, by, f.key(), day, dish, cook))
	}

	first := set(f.ari, today, " Baked  pasta ", nil)
	f.wantDinners(today + " Baked pasta anyone")
	set(f.sam, today, "Baked pasta", &f.bo)
	f.wantDinners(today + " Baked pasta Bo")
	f.refuses(errTaken, first(ctx, f.ari)) // Sam has changed it since
	second := set(f.ari, today, "Soup", &f.sam.ID)
	f.wantDinners(today + " Soup Sam")
	f.ok(second(ctx, f.ari))
	f.wantDinners(today + " Baked pasta Bo")
	back := f.must(h.RemoveDinner(ctx, f.sam, today))
	f.wantDinners()
	f.ok(back(ctx, f.sam))
	f.wantDinners(today + " Baked pasta Bo")

	// A new name is on the dinners to come too.
	f.must(h.ChangePerson(ctx, f.ari, f.bo, PersonInput{Name: "Bobbie"}))
	f.wantDinners(today + " Baked pasta Bobbie")

	var wg sync.WaitGroup
	for i, by := range []Actor{f.ari, f.sam, f.ari, f.sam} {
		wg.Go(func() {
			if _, err := h.SetDinner(ctx, by, f.key(), day(1), fmt.Sprint("Dish ", i), nil); err != nil {
				t.Error(err)
			}
		})
	}
	wg.Wait()
	tasks, err := f.ari.Caller.Tasks(ctx, lists.Dinner)
	f.ok(err)
	if n := len(slices.DeleteFunc(tasks, func(t opentodo.Task) bool { return t.DeletedAt != nil || t.Due.Date != day(1) })); n != 1 {
		t.Errorf("%d dinners on one evening", n)
	}
	f.must(h.RemoveDinner(ctx, f.ari, day(1)))

	// Written in OpenTodo, once and every week. The week's own comes before what repeats, and leaves it in peace.
	f.ot.Post(t, f.ot.Ari, "/tasks", map[string]any{"title": "Pizza", "project_id": lists.Dinner, "due": opentodo.Due{Date: day(2)}, "recurrence": "every 7 days", "assignee_id": f.ari.ID}, nil)
	f.ot.Post(t, f.ot.Ari, "/tasks", map[string]any{"title": "Rice", "project_id": lists.Dinner, "due": opentodo.Due{Date: day(3)}}, nil)
	f.wantDinners(today+" Baked pasta Bobbie", day(2)+" Pizza Ari", day(3)+" Rice anyone")
	_, err = h.RemoveDinner(ctx, f.ari, day(2))
	f.refuses(errRepeats, err)
	undo := set(f.ari, day(2), "Salad", nil)
	f.wantDinners(today+" Baked pasta Bobbie", day(2)+" Salad anyone", day(3)+" Rice anyone")
	f.ok(undo(ctx, f.ari))
	f.wantDinners(today+" Baked pasta Bobbie", day(2)+" Pizza Ari", day(3)+" Rice anyone")

	_, err = h.SetDinner(ctx, f.ari, f.key(), today, " ", nil)
	f.refuses(errEmpty, err)
	_, err = h.SetDinner(ctx, f.ari, f.key(), "someday", "Soup", nil)
	f.refuses(errMissing, err)

	// Days go by.
	h.Now = func() time.Time { return time.Now().AddDate(0, 0, 3) }
	f.ok(h.CloseDinners(ctx, f.ot.Client))
	tasks, err = f.ari.Caller.Tasks(ctx, lists.Dinner)
	f.ok(err)
	for _, task := range tasks {
		if task.DeletedAt == nil && task.CompletedAt == nil && task.Due.Date < day(3) {
			t.Errorf("%s of %s is overdue in OpenTodo", task.Title, task.Due.Date)
		}
	}
	h.Now = func() time.Time { return time.Now().AddDate(0, 0, 30) }
	f.must(h.SetDinner(ctx, f.ari, f.key(), day(29), "baked pasta", nil))
	past := []string{}
	for _, d := range f.read().Dinners {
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

func TestRecipes(t *testing.T) {
	f := setUp(t)
	h := f.home
	var lists Lists
	f.ok(h.Store.Lists(ctx, &lists))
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

	// A better name is on the dinners too, also on those of before.
	f.must(h.SetDinner(ctx, f.sam, f.key(), day(1), "Pasta", nil))
	f.must(h.SetDinner(ctx, f.sam, f.key(), day(-3), "pasta", nil))
	renamed := f.must(h.ChangeRecipe(ctx, f.sam, id, RecipeInput{Name: "Baked pasta", Ingredients: []string{"500 g pasta"}, Text: "Boil.\nBake."}))
	want(`Baked pasta [500 g pasta] "Boil.\nBake."`)
	for _, d := range f.read().Dinners {
		if d.Dish != "Baked pasta" {
			t.Errorf("%+v", d)
		}
	}
	f.ok(renamed(ctx, f.sam))
	want(`Pasta [400 g pasta cheese] "Boil.\nBake."`)
	f.wantDinners(day(1) + " Pasta anyone")

	// Undo does not take back what someone wrote since.
	changed := f.must(h.ChangeRecipe(ctx, f.sam, id, RecipeInput{Name: "Pasta", Text: "Boil."}))
	_, err = f.ari.Caller.PatchNote(ctx, id, "", map[string]any{"description": "Order pizza."})
	f.ok(err)
	f.refuses(errTaken, changed(ctx, f.sam))
	want(`Pasta [] "Order pizza."`)

	removed := f.must(h.RemoveRecipe(ctx, f.ari, id))
	want("")
	f.wantDinners(day(1) + " Pasta anyone")
	f.ok(removed(ctx, f.ari))
	f.ok(added(ctx, f.ari))
	want("")

	// Written in OpenTodo, with a line that was added at the end and is in no device's copy yet.
	f.ot.Post(t, f.ot.Ari, "/notes", map[string]any{"title": "Cake", "project_id": lists.Dinner, "description": "Grandma's.\n\n- flour\n\nMix."}, &note)
	f.ot.Post(t, f.ot.Ari, "/notes/"+note.ID+"/append", map[string]any{"text": "Less sugar!"}, nil)
	f.ot.Post(t, f.ot.Ari, "/notes", map[string]any{"title": "Private", "description": "- secret"}, nil)
	want(`Cake [flour] "Grandma's.\n\nMix.\n\nLess sugar!"`)
	f.must(h.ChangeRecipe(ctx, f.sam, note.ID, RecipeInput{Name: "Cake", Ingredients: []string{"flour", "eggs"}, Text: "Grandma's.\n\nMix.\n\nLess sugar!"}))
	want(`Cake [flour eggs] "Grandma's.\n\nMix.\n\nLess sugar!"`)
}

// A home from before dinners works without them, and has them once its owner signs in again.
func TestDinnerComesLater(t *testing.T) {
	f := setUp(t)
	var lists Lists
	f.ok(f.home.Store.Lists(ctx, &lists))
	f.ok(f.ot.Ari.Session.DeleteProject(ctx, lists.Dinner))
	lists.Dinner, lists.Cook = "", ""
	f.ok(f.home.Store.SetLists(ctx, lists))
	if h := f.read(); !slices.Equal(h.Missing, []string{"dinner"}) || h.Dinners == nil || h.Recipes == nil {
		t.Errorf("%+v", h)
	}
	_, err := f.home.SetDinner(ctx, f.ari, f.key(), day(0), "Soup", nil)
	f.refuses(errNotReady, err)
	f.ok(f.home.CloseDinners(ctx, f.ot.Client))

	f.ok(f.home.Renew(ctx, f.ot.Ari.Session, f.ot.WorkspaceID))
	f.must(f.home.SetDinner(ctx, f.sam, f.key(), day(0), "Soup", &f.sam.ID))
	f.wantDinners(day(0) + " Soup Sam")

	// Deleted on purpose, it stays so until someone asks for it.
	f.ok(f.home.Store.Lists(ctx, &lists))
	f.ok(f.ot.Ari.Session.DeleteProject(ctx, lists.Dinner))
	f.ok(f.home.Renew(ctx, f.ot.Ari.Session, f.ot.WorkspaceID))
	if h := f.read(); !slices.Equal(h.Missing, []string{"dinner"}) {
		t.Errorf("%v", h.Missing)
	}
	f.ok(f.home.Prepare(ctx, f.ot.Ari.Session, f.ot.WorkspaceID, "en", nil))
	if h := f.read(); len(h.Missing) != 0 {
		t.Errorf("%v", h.Missing)
	}
}
