package household

import (
	"slices"
	"testing"
)

func TestPictures(t *testing.T) {
	f := setUp(t)
	picture := func(title string) string {
		f.Helper()
		h := f.read()
		i := slices.IndexFunc(h.Chores, func(c Chore) bool { return c.Title == title })
		if i < 0 {
			f.Fatalf("no %s", title)
		}
		return h.Chores[i].Picture
	}
	// No field until someone chooses.
	f.must(f.home.AddChore(ctx, f.ari, f.key(), ChoreInput{Title: "Empty the dishwasher"}))
	if got := picture("Empty the dishwasher"); got != "" {
		f.Error(got)
	}
	f.must(f.home.AddChore(ctx, f.ari, f.key(), ChoreInput{Title: "Grandpa’s garden", Picture: "sprout"}))
	if got := picture("Grandpa’s garden"); got != "sprout" {
		f.Error(got)
	}
	id := f.read().Chores[slices.IndexFunc(f.read().Chores, func(c Chore) bool { return c.Title == "Grandpa’s garden" })].ID
	tablet := f.ari
	tablet.Shared = true
	undo := f.must(f.home.ChangeChore(ctx, tablet, id, ChoreInput{Title: "Grandpa’s garden", Picture: "flower"}))
	if got := picture("Grandpa’s garden"); got != "flower" {
		f.Error(got)
	}
	f.ok(undo(ctx, tablet))
	if got := picture("Grandpa’s garden"); got != "sprout" {
		f.Error(got)
	}
	// A change of something else keeps it.
	f.must(f.home.ChangeChore(ctx, f.sam, id, ChoreInput{Title: "The garden", Picture: "sprout"}))
	if got := picture("The garden"); got != "sprout" {
		f.Error(got)
	}
	if _, err := f.home.ChangeChore(ctx, f.sam, id, ChoreInput{Title: "The garden", Picture: "<img>"}); err == nil {
		f.Error("a picture that is no drawing")
	}
}

func TestOrderPeople(t *testing.T) {
	f := setUp(t)
	places := func() map[string]int {
		f.Helper()
		got := map[string]int{}
		for _, p := range f.read().People {
			got[p.ID] = p.Place
		}
		return got
	}
	ids := []string{}
	for _, p := range f.read().People {
		if p.Place != 0 {
			f.Fatalf("placed before anyone chose: %+v", p)
		}
		ids = append([]string{p.ID}, ids...)
	}
	undo := f.must(f.home.OrderPeople(ctx, f.ari, ids))
	got := places()
	for i, id := range ids {
		if got[id] != i+1 {
			f.Errorf("%s at %d, want %d", f.who(&id), got[id], i+1)
		}
	}
	// Moved again, then undone: back to the first order.
	again := slices.Clone(ids)
	again[0], again[1] = again[1], again[0]
	back := f.must(f.home.OrderPeople(ctx, f.ari, again))
	f.ok(back(ctx, f.ari))
	if got := places(); got[ids[0]] != 1 || got[ids[1]] != 2 {
		f.Errorf("not back: %v", got)
	}
	f.ok(undo(ctx, f.ari))
	for id, place := range places() {
		if place != 0 {
			f.Errorf("%s still at %d", f.who(&id), place)
		}
	}
	if _, err := f.home.OrderPeople(ctx, f.ari, ids[1:]); err == nil {
		f.Error("an order without everyone")
	}
}
