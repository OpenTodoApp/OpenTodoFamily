package household

import (
	"strings"
	"testing"
	"time"
)

func TestMoveAfter(t *testing.T) {
	uneven := &Stay{From: "2026-12-21", First: "a", Runs: []int{2, 2, 3, 2, 2, 3}}
	for _, c := range []struct {
		stay      *Stay
		day, want string
	}{
		{uneven, "2026-12-21", "2026-12-23"},
		{uneven, "2026-12-23", "2026-12-25"},
		{uneven, "2026-12-25", "2026-12-28"},
		{&Stay{From: "2026-12-21", First: "a", Runs: []int{7, 7}, Changes: []StayChange{{"2026-12-24", "2026-12-24", "b"}}}, "2026-12-22", "2026-12-24"},
		{&Stay{Home: "a"}, "2026-12-21", ""},
		{&Stay{Changes: []StayChange{{"2026-12-24", "2026-12-24", "b"}}}, "2026-12-21", ""}, // no rhythm
		{nil, "2026-12-21", ""},
	} {
		if got := c.stay.moveAfter(c.day); got != c.want {
			t.Errorf("%+v after %s: %q, not %q", c.stay, c.day, got, c.want)
		}
	}
}

func TestBagDay(t *testing.T) {
	for _, c := range [][3]string{
		{"2026-12-23T17:00", "2026-12-20", "2026-12-22"},
		{"2026-12-23", "2026-12-23", "2026-12-23"}, // today
		{"2026-12-23", "2026-12-22", "2026-12-22"},
		{"2026-12-23", "2026-12-28", "2026-12-22"}, // long over
	} {
		if got, err := bagDay(c[0], c[1], time.UTC); err != nil || got != c[2] {
			t.Errorf("%v: %s %v", c, got, err)
		}
	}
}

// packed is the bag as "title|day|whose|towel✓, goggles".
func (f *fixture) packed() string {
	f.Helper()
	bags := []string{}
	for _, c := range f.read().Chores {
		if c.Ride == nil || c.Ride.Way != bag {
			continue
		}
		things := []string{}
		for _, s := range c.Steps {
			if s.Done {
				s.Title += "✓"
			}
			things = append(things, s.Title)
		}
		bags = append(bags, strings.Join([]string{c.Title, c.Day, f.who(c.whose()), strings.Join(things, ", ")}, "|"))
	}
	return strings.Join(bags, "; ")
}

func (f *fixture) wantBag(want string) {
	f.Helper()
	if got := f.packed(); got != want {
		f.Errorf("got  %q\nwant %q", got, want)
	}
}

// later is so many days from now, with the appointments that are over put away.
func (f *fixture) later(days int) {
	f.Helper()
	f.home.Now = func() time.Time { return time.Now().AddDate(0, 0, days) }
	f.ok(f.home.CloseAppointments(ctx, f.ot.Client))
	f.settle()
	f.settle() // nothing more happens the second time
}

func TestBagOfAnAppointment(t *testing.T) {
	f := setUp(t)
	things := func(names ...string) *BagInput {
		return &BagInput{Title: "Bag for Swimming", PersonID: &f.bo, Things: names}
	}
	swimming := AppointmentInput{Title: "Swimming", Day: day(3), Time: "17:00", Repeat: &Repeat{Days: 7, From: "fixed"}, People: []string{f.bo}, Bag: things("Towel", " Goggles ", "towel")}
	key := f.key()
	undo := f.must(f.home.AddAppointment(ctx, f.ari, key, swimming))
	f.must(f.home.AddAppointment(ctx, f.ari, key, swimming)) // sent again
	first := "Bag for Swimming|" + day(2) + "|Bo|Towel, Goggles"
	f.wantBag(first)
	f.ok(undo(ctx, f.ari))
	f.wantBag("")
	f.must(f.home.AddAppointment(ctx, f.ari, f.key(), swimming))
	id := f.read().Appointments[0].ID
	change := func(in AppointmentInput) Undo {
		t.Helper()
		return f.must(f.home.ChangeAppointment(ctx, f.sam, f.key(), id, in))
	}

	// An app that does not know of bags; other things; none.
	in := swimming
	in.Bag = nil
	change(in)
	f.wantBag(first)
	in.Bag = things("Goggles", "Cap")
	undo = change(in)
	f.wantBag("Bag for Swimming|" + day(2) + "|Bo|Goggles, Cap")
	f.ok(undo(ctx, f.sam))
	f.wantBag(first)
	in.Bag = things(" ")
	undo = change(in)
	f.wantBag("")
	f.ok(undo(ctx, f.sam))
	f.wantBag(first)

	// Another day, and back.
	in = swimming
	in.Day = day(5)
	undo = change(in)
	f.wantBag("Bag for Swimming|" + day(4) + "|Bo|Towel, Goggles")
	f.ok(undo(ctx, f.sam))
	f.wantBag(first)
	f.settle()
	f.wantBag(first)

	// Only the towel was packed, and the day is over.
	bagID := f.find("Bag for Swimming").ID
	f.must(f.home.TickStep(ctx, f.ari, bagID, day(2), "Towel", true))
	f.wantBag("Bag for Swimming|" + day(2) + "|Bo|Towel✓, Goggles")
	f.later(2)
	f.wantBag("Bag for Swimming|" + day(2) + "|Bo|Towel✓, Goggles")
	f.later(4)
	f.wantBag("Bag for Swimming|" + day(9) + "|Bo|Towel, Goggles")

	// All of it was packed: it is the turn of the next time at once, and stays so when this time is over.
	f.later(9)
	f.must(f.home.Tick(ctx, f.ari, bagID, day(9), &f.bo, time.Time{}))
	f.wantBag("Bag for Swimming|" + day(16) + "|Bo|Towel, Goggles")
	f.must(f.home.TickStep(ctx, f.ari, bagID, day(16), "Towel", true))
	f.later(10)
	f.wantBag("Bag for Swimming|" + day(16) + "|Bo|Towel✓, Goggles")

	undo = f.must(f.home.RemoveAppointment(ctx, f.sam, id))
	f.wantBag("")
	f.ok(undo(ctx, f.sam))
	f.wantBag("Bag for Swimming|" + day(16) + "|Bo|Towel✓, Goggles")
}

func TestBagForTheSameDay(t *testing.T) {
	f := setUp(t)
	f.must(f.home.AddAppointment(ctx, f.ari, f.key(), AppointmentInput{Title: "Choir", Day: day(0), Repeat: &Repeat{Days: 7, From: "fixed"},
		Bag: &BagInput{Title: "Bag for Choir", Things: []string{"Sheets"}}}))
	f.wantBag("Bag for Choir|" + day(0) + "|anyone|Sheets")
	f.must(f.home.Tick(ctx, f.ari, f.find("Bag for Choir").ID, day(0), &f.ari.ID, time.Time{}))
	f.later(1)
	f.wantBag("Bag for Choir|" + day(6) + "|anyone|Sheets")
}

func TestBagForTheOtherHome(t *testing.T) {
	f := setUp(t)
	event := staying + f.bo
	set := func(things ...string) (Undo, error) {
		return f.home.SetRides(ctx, f.ari, f.key(), event, nil, &BagInput{Title: "Bo's bag", PersonID: &f.bo, Things: things})
	}
	if _, err := set("Teddy"); err != errMissing {
		t.Error("one home:", err)
	}
	f.must(f.home.SetHomes(ctx, f.ari, &Homes{"Hill", "River"}))
	f.must(f.home.SetStay(ctx, f.ari, f.bo, Stay{From: day(-1), First: "a", Runs: []int{3, 2, 3, 3}}))
	undo := f.must(set("Teddy", "Charger"))
	f.wantBag("Bo's bag|" + day(1) + "|Bo|Teddy, Charger")
	f.ok(undo(ctx, f.ari))
	f.wantBag("")
	f.must(set("Teddy", "Charger"))

	// Bo goes in 2, 4 and 7 days.
	id := f.find("Bo's bag").ID
	f.later(1)
	f.must(f.home.Tick(ctx, f.ari, id, day(1), &f.bo, time.Time{}))
	f.wantBag("Bo's bag|" + day(3) + "|Bo|Teddy, Charger")
	f.later(3)
	f.wantBag("Bo's bag|" + day(3) + "|Bo|Teddy, Charger")
	f.must(f.home.Tick(ctx, f.ari, id, day(3), &f.bo, time.Time{}))
	f.later(5)
	f.wantBag("Bo's bag|" + day(6) + "|Bo|Teddy, Charger")

	// Bo lives in one home now: the bag can still be put away.
	f.must(f.home.SetStay(ctx, f.ari, f.bo, Stay{Home: "a"}))
	undo = f.must(set())
	f.wantBag("")
	f.ok(undo(ctx, f.ari))
	f.wantBag("Bo's bag|" + day(6) + "|Bo|Teddy, Charger")
}
