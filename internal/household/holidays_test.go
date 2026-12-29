package household

import (
	"slices"
	"testing"
	"time"
)

func TestOutOfHolidays(t *testing.T) {
	christmas := []Away{{"2026-12-24", "2027-01-06"}, {"2027-01-07", "2027-01-07"}}
	closed := func(day string) bool { return inHolidays(christmas, day) }
	school := &Repeat{Days: 7, From: "fixed", Rule: "every weekday"}
	for _, x := range []struct {
		r         *Repeat
		day, want string
	}{
		{school, "2026-12-24", "2027-01-08"}, // two holidays in a row, then a Friday
		{&Repeat{Days: 7, From: "fixed", Rule: "every monday, thursday"}, "2026-12-24", "2027-01-11"},
		{&Repeat{Days: 1, From: "fixed"}, "2026-12-28", "2027-01-08"},
		{&Repeat{Days: 7, From: "fixed"}, "2026-12-29", "2027-01-12"},       // stays a Tuesday
		{&Repeat{Days: 3, From: "elastic"}, "2026-12-29", "2027-01-08"},     // the first day there is
		{&Repeat{Days: 7, Rule: "every month"}, "2026-12-29", "2027-01-08"}, // words of OpenTodo's own
	} {
		if got := x.r.outOf(closed, x.day, x.day); got != x.want {
			t.Errorf("%+v from %s: %s, want %s", *x.r, x.day, got, x.want)
		}
	}
	if d := (&Repeat{Rule: "every 2nd tuesday"}).weekdays(); d != nil {
		t.Errorf("%v", d)
	}
	if d := school.weekdays(); !slices.Equal(d, []time.Weekday{1, 2, 3, 4, 5}) {
		t.Errorf("%v", d)
	}

	// Holidays that end sooner, or go, give the chore back; another day it was given stays.
	now := time.Date(2026, 12, 28, 9, 0, 0, 0, time.UTC) // a Monday
	c := &Chore{Repeat: school, Day: "2027-01-08", NotInHolidays: true}
	if got := c.backFrom(christmas, nil, now); got != "2026-12-28" {
		t.Errorf("gone: %q", got)
	}
	if got := c.backFrom(christmas, []Away{{"2026-12-24", "2026-12-31"}}, now); got != "2027-01-01" {
		t.Errorf("shorter: %q", got)
	}
	c.DoneAt = now.UnixMilli()
	if got := c.backFrom(christmas, nil, now); got != "2026-12-29" {
		t.Errorf("done today: %q", got)
	}
	c.Day = "2027-01-15"
	if got := c.backFrom(christmas, nil, now); got != "" {
		t.Errorf("another day: %q", got)
	}
}

func TestHolidays(t *testing.T) {
	f := setUp(t)
	yes := true
	bed := f.add(ChoreInput{Title: "Bed", HolderID: &f.bo, Repeat: daily, NotInHolidays: &yes})
	f.add(ChoreInput{Title: "Bins", Repeat: daily})
	want := func(title, day string) {
		f.Helper()
		if c := f.find(title); c.Day != day {
			f.Errorf("%s on %s, want %s", title, c.Day, day)
		}
	}
	want("Bed", day(0))

	tablet := f.ari
	tablet.Shared = true
	if _, err := f.home.SetHolidays(ctx, tablet, []Away{{day(0), day(2)}}); err != errNotYours {
		f.Errorf("on the tablet: %v", err)
	}
	if _, err := f.home.SetHolidays(ctx, f.ari, []Away{{day(2), day(0)}}); err != errMissing {
		f.Errorf("the wrong way round: %v", err)
	}
	undo := f.must(f.home.SetHolidays(ctx, f.ari, []Away{{day(0), day(2)}}))
	want("Bed", day(3))
	want("Bins", day(0))
	// It says so in OpenTodo too, and nothing was done.
	task, err := f.ari.Caller.Task(ctx, bed)
	f.ok(err)
	if dayOf(task) != day(3) || f.find("Bed").DoneAt != 0 {
		f.Errorf("in OpenTodo: %s", dayOf(task))
	}
	f.must(f.home.SetHolidays(ctx, f.ari, []Away{{day(0), day(1)}})) // a day shorter
	want("Bed", day(2))
	f.ok(undo(ctx, f.ari))
	want("Bed", day(0))

	// Done the day before they begin: the next day comes after them, and Undo brings this one back.
	f.must(f.home.SetHolidays(ctx, f.ari, []Away{{day(1), day(4)}}))
	want("Bed", day(0))
	back := f.must(f.home.Tick(ctx, f.ari, bed, day(0), &f.bo, time.Time{}))
	want("Bed", day(5))
	f.ok(back(ctx, f.ari))
	want("Bed", day(0))

	// A change that does not say keeps it; one that says no gives the holidays back.
	in := f.find("Bed").input()
	in.NotInHolidays, in.Title = nil, "Make the bed"
	f.must(f.home.ChangeChore(ctx, f.ari, bed, in))
	if !f.find("Make the bed").NotInHolidays {
		f.Error("forgotten")
	}
	no := false
	in.NotInHolidays = &no
	f.must(f.home.ChangeChore(ctx, f.ari, bed, in))
	f.must(f.home.Tick(ctx, f.ari, bed, day(0), &f.bo, time.Time{}))
	want("Make the bed", day(1))
}

func TestSchoolDaysInOpenTodo(t *testing.T) {
	f := setUp(t)
	for _, rule := range []string{"every weekday", "every monday, wednesday, friday"} {
		f.add(ChoreInput{Title: rule, Repeat: &Repeat{Days: 7, From: "fixed", Rule: rule}})
		if c := f.find(rule); c.Repeat == nil || c.Repeat.Rule != rule {
			f.Errorf("%s became %+v", rule, c.Repeat)
		}
	}
}
