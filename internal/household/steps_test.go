package household

import (
	"errors"
	"slices"
	"strings"
	"testing"
	"time"
)

func (f *fixture) steps(title string) string {
	f.Helper()
	all := []string{}
	for _, s := range f.find(title).Steps {
		if s.Done {
			s.Title = "✓" + s.Title
		}
		all = append(all, s.Title)
	}
	return strings.Join(all, " ")
}

func (f *fixture) sees(title, want string) {
	f.Helper()
	if got := f.steps(title); got != want {
		f.Errorf("%s: %q, not %q", title, got, want)
	}
}

func TestSteps(t *testing.T) {
	f := setUp(t)
	daily := &Repeat{Days: 1, From: "fixed"}
	id := f.add(ChoreInput{Title: "Close the home", Repeat: daily, Steps: []string{"Lights", " Lights ", "", "Heating", "Door"}})
	f.sees("Close the home", "Lights Heating Door")

	step := func(name string, on bool) Undo {
		f.Helper()
		return f.must(f.home.TickStep(ctx, f.sam, id, f.find("Close the home").Day, name, on))
	}
	undo := step("Lights", true)
	step("Lights", true) // tapped twice
	f.sees("Close the home", "✓Lights Heating Door")
	f.ok(undo(ctx, f.sam))
	f.sees("Close the home", "Lights Heating Door")
	step("Lights", true)
	step("Heating", true)
	step("Heating", false)
	if _, err := f.home.TickStep(ctx, f.sam, id, day(0), "Windows", true); !errors.Is(err, errMissing) {
		t.Error(err)
	}

	// Finishing the chore finishes its steps, and the next day begins with the first one.
	undo = f.must(f.home.Tick(ctx, f.sam, id, day(0), &f.sam.ID, time.Time{}))
	f.sees("Close the home", "Lights Heating Door")
	if got := f.find("Close the home").Day; got != day(1) {
		t.Error(got)
	}
	f.must(f.home.TickStep(ctx, f.ari, id, day(0), "Lights", true)) // from a phone that still shows today
	f.sees("Close the home", "Lights Heating Door")
	f.ok(undo(ctx, f.sam))
	f.sees("Close the home", "✓Lights Heating Door")

	// A change keeps the tick of what stays, and leaves the steps alone when it says nothing of them.
	in := f.find("Close the home").input()
	f.must(f.home.ChangeChore(ctx, f.ari, id, in))
	f.sees("Close the home", "✓Lights Heating Door")
	in.Steps = []string{"Door", "Lights", "Cat in"}
	undo = f.must(f.home.ChangeChore(ctx, f.ari, id, in))
	f.sees("Close the home", "Door ✓Lights Cat in")
	f.ok(undo(ctx, f.ari))
	f.sees("Close the home", "✓Lights Heating Door")

	undo = f.must(f.home.RemoveChore(ctx, f.ari, id))
	f.ok(undo(ctx, f.ari))
	f.sees("Close the home", "✓Lights Heating Door")
	in.Steps = []string{}
	f.must(f.home.ChangeChore(ctx, f.ari, id, in))
	f.sees("Close the home", "")
	if _, err := f.home.AddChore(ctx, f.ari, f.key(), ChoreInput{Title: "Long", Day: day(0), Steps: strings.Fields(strings.Repeat("a b c d ", 8) + "1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30")}); err == nil {
		t.Error("too many steps were kept")
	}
	if slices.ContainsFunc(f.read().Chores, func(c Chore) bool { return c.Title == "Long" }) {
		t.Error("half of it is there")
	}
}

func TestStepsOfWhatHappensOnce(t *testing.T) {
	f := setUp(t)
	id := f.add(ChoreInput{Title: "Room for guests", Steps: []string{"Sheets", "Towels"}})
	f.must(f.home.TickStep(ctx, f.sam, id, day(0), "Sheets", true))
	undo := f.must(f.home.Tick(ctx, f.sam, id, day(0), &f.sam.ID, time.Time{}))
	f.ok(undo(ctx, f.sam))
	f.sees("Room for guests", "✓Sheets Towels")
	h := f.read()
	if len(h.Chores) != 1 {
		t.Errorf("a step became a chore: %+v", h.Chores)
	}
	if h.Load != nil && h.Load.Lately[f.sam.ID] != 0 {
		t.Errorf("steps count as chores: %+v", h.Load)
	}
}
