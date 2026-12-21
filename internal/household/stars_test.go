package household

import (
	"fmt"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

func TestStarsIn(t *testing.T) {
	for v, want := range map[any]int{3.0: 3, 10.0: 10, 11.0: 0, 0.0: 0, -2.0: 0, 2.5: 0, "4": 4, " ": 0, true: 0} {
		if got := starsIn(opentodo.Task{Fields: map[string]any{"f": v}}, "f"); got != want {
			t.Errorf("%v: %d, want %d", v, got, want)
		}
	}
	if starsIn(opentodo.Task{Fields: map[string]any{"f": 3.0}}, "") != 0 {
		t.Error("without the field")
	}
}

func TestStarsWeekAndMonth(t *testing.T) {
	h := &Household{People: []Person{{ID: "a", Name: "Ari", Account: true}}}
	at := func(s string) *opentodo.Millis {
		d, _ := time.ParseInLocation("2006-01-02 15:04", s, time.Local)
		m := opentodo.Millis(d.UnixMilli())
		return &m
	}
	s := &source{chores: []opentodo.Task{
		{CompletedBy: "a", CompletedAt: at("2026-11-30 23:59")},                                   // the month before
		{CompletedBy: "a", CompletedAt: at("2026-12-01 00:00"), Fields: map[string]any{"s": 4.0}}, // this month
		{CompletedBy: "a", CompletedAt: at("2026-12-14 00:00"), Fields: map[string]any{"s": 2.0}}, // this Monday
		{CompletedBy: "a", CompletedAt: at("2026-12-13 23:00")},                                   // last Sunday
		{CompletedBy: "a", CompletedAt: at("2026-12-15 10:00"), Skipped: true},
		{CompletedBy: "b", CompletedAt: at("2026-12-15 10:00")}, // not of the home
	}}
	now, _ := time.ParseInLocation(time.DateTime, "2026-12-20 18:00:00", time.Local) // a Sunday
	got := s.stars(h, Lists{Stars: "s", Holders: "h"}, now)
	if got.Week["a"] != 2 || got.Month["a"] != 7 || got.Total["a"] != 8 || len(got.Total) != 1 {
		t.Errorf("%+v", got)
	}
}

func TestStars(t *testing.T) {
	f := setUp(t)
	ari, sam, bo := f.ari.ID, f.sam.ID, f.bo
	count := func(by Actor) string {
		f.Helper()
		h, err := f.home.Read(ctx, by)
		f.ok(err)
		if h.Stars == nil {
			return "off"
		}
		return fmt.Sprintf("Ari %d %d %d, Sam %d, Bo %d", h.Stars.Week[ari], h.Stars.Month[ari], h.Stars.Total[ari], h.Stars.Total[sam], h.Stars.Total[bo])
	}
	wantCount := func(want string) {
		f.Helper()
		if got := count(f.sam); got != want {
			f.Errorf("%s, want %s", got, want)
		}
	}
	stars := func(n int) *int { return &n }

	// Off until someone turns them on: no count, and no field in OpenTodo.
	bins := f.add(ChoreInput{Title: "Bins", HolderID: &sam, Repeat: daily})
	f.must(f.home.Tick(ctx, f.sam, bins, day(0), &sam, time.Time{}))
	wantCount("off")
	var lists Lists
	f.ok(f.home.Store.Lists(ctx, &lists))
	if lists.Stars != "" {
		f.Error("a field before stars were on")
	}

	// Not on a shared screen, and not by a helper (refused by the server's routes).
	tablet := f.ari
	tablet.Shared = true
	if _, err := f.home.SetStars(ctx, tablet, true); err != errNotYours {
		f.Errorf("on the tablet: %v", err)
	}

	undo := f.must(f.home.SetStars(ctx, f.ari, true))
	f.must(f.home.SetStars(ctx, f.ari, true)) // sent twice
	// A chore nobody gave stars to is worth one, also for a day done before they were on.
	wantCount("Ari 0 0 0, Sam 1, Bo 0")
	f.ok(undo(ctx, f.ari))
	wantCount("off")
	f.must(f.home.SetStars(ctx, f.ari, true))

	// A value, on a chore that repeats; who did it gets it.
	oven := f.add(ChoreInput{Title: "Oven", HolderID: &bo, Repeat: daily, Stars: stars(8)})
	if c := f.find("Oven"); c.Stars != 8 {
		f.Errorf("oven: %d", c.Stars)
	}
	f.must(f.home.Tick(ctx, f.ari, oven, day(0), &bo, time.Time{})) // Ari ticks it for Bo
	wantCount("Ari 0 0 0, Sam 1, Bo 8")

	// Changed later: the day done keeps its value.
	c := f.find("Oven")
	in := c.input()
	in.Stars = stars(2)
	f.must(f.home.ChangeChore(ctx, f.ari, oven, in))
	if c := f.find("Oven"); c.Stars != 2 {
		f.Errorf("oven: %d", c.Stars)
	}
	wantCount("Ari 0 0 0, Sam 1, Bo 8")

	// A change that does not say keeps it; out of range is refused.
	in.Stars = nil
	in.Title = "Clean the oven"
	f.must(f.home.ChangeChore(ctx, f.ari, oven, in))
	if c := f.find("Clean the oven"); c.Stars != 2 {
		f.Errorf("kept: %d", c.Stars)
	}
	in.Stars = stars(11)
	if _, err := f.home.ChangeChore(ctx, f.ari, oven, in); err != errMissing {
		f.Errorf("11 stars: %v", err)
	}

	// Anyone's, and nobody says who: nobody's.
	plants := f.add(ChoreInput{Title: "Plants", Stars: stars(3)})
	f.must(f.home.Tick(ctx, f.ari, plants, day(0), nil, time.Time{}))
	wantCount("Ari 0 0 0, Sam 1, Bo 8")

	// Ticked in OpenTodo: the account that ticked.
	cat := f.add(ChoreInput{Title: "Cat", Stars: stars(4)})
	f.doneInOpenTodo(cat)
	wantCount("Ari 4 4 4, Sam 1, Bo 8")

	// Undo of a tick takes its stars back; ticked twice counts once.
	dishes := f.add(ChoreInput{Title: "Dishes", HolderID: &ari, Stars: stars(5)})
	undoTick := f.must(f.home.Tick(ctx, f.ari, dishes, day(0), &ari, time.Time{}))
	f.must(f.home.Tick(ctx, f.ari, dishes, day(0), &ari, time.Time{}))
	wantCount("Ari 9 9 9, Sam 1, Bo 8")
	f.ok(undoTick(ctx, f.ari))
	wantCount("Ari 4 4 4, Sam 1, Bo 8")

	// A removed chore keeps the stars of its days done.
	f.must(f.home.RemoveChore(ctx, f.ari, oven))
	wantCount("Ari 4 4 4, Sam 1, Bo 8")

	// A new name keeps them.
	f.must(f.home.ChangePerson(ctx, f.ari, bo, PersonInput{Name: "Bobo", Icon: "turtle", Hue: "teal"}))
	wantCount("Ari 4 4 4, Sam 1, Bo 8")

	// A helper's link reads its own count only.
	helper := f.ari
	helper.Helper = bo
	if h, err := f.home.Read(ctx, helper); err != nil || len(h.Stars.Total) != 1 || h.Stars.Total[bo] != 8 {
		f.Errorf("helper: %+v %v", h.Stars, err)
	}
	// The shared screen reads everyone's.
	if got := count(tablet); got != "Ari 4 4 4, Sam 1, Bo 8" {
		f.Errorf("tablet: %s", got)
	}

	// Off and on again: the same count.
	f.must(f.home.SetStars(ctx, f.ari, false))
	wantCount("off")
	f.must(f.home.SetStars(ctx, f.ari, true))
	wantCount("Ari 4 4 4, Sam 1, Bo 8")

	// Changed in OpenTodo: what is not 1 to 10 counts as none.
	f.ok(f.home.Store.Lists(ctx, &lists))
	_, err := f.ari.Caller.PatchTask(ctx, bins, map[string]any{"fields": map[string]any{lists.Stars: 5}})
	f.ok(err)
	if c := f.find("Bins"); c.Stars != 5 {
		f.Errorf("bins: %d", c.Stars)
	}
}
