package household

import (
	"testing"
	"time"
)

func TestSchoolDays(t *testing.T) {
	// Thursday 4 February 2027 is Day 4 of 5; Friday is a day off, and written twice.
	s := &SchoolDays{5, "2027-02-04", 4}
	off := []Away{{"2027-02-05", "2027-02-05"}, {"2027-02-05", "2027-02-06"}, {"2027-02-15", "2027-02-19"}}
	for day, want := range map[string]int{
		"2027-02-03": 3, "2027-01-29": 5, "2027-01-28": 4, // before
		"2027-02-04": 4, "2027-02-05": 5, "2027-02-06": 5, "2027-02-08": 5, "2027-02-09": 1, "2027-02-12": 4, "2027-02-15": 5, "2027-02-22": 5,
	} {
		if got := s.number(off, day); got != want {
			t.Errorf("%s: Day %d, want %d", day, got, want)
		}
	}
	for _, x := range []struct {
		days       []int
		from, want string
	}{
		{[]int{5}, "2027-02-05", "2027-02-08"},
		{[]int{5}, "2027-02-09", "2027-02-22"},
		{[]int{1, 3}, "2027-02-10", "2027-02-11"},
	} {
		if got := s.next(off, x.days, x.from); got != x.want {
			t.Errorf("%v from %s: %s, want %s", x.days, x.from, got, x.want)
		}
	}
	// Overdue, it stays; in the holidays it does not.
	if got := s.onItsDay(off, []int{3}, "2027-02-03", "2027-02-04"); got != "2027-02-03" {
		t.Errorf("overdue: %s", got)
	}
	if got := s.onItsDay(off, []int{4}, "2027-02-12", "2027-02-15"); got != "2027-02-26" {
		t.Errorf("overdue in the holidays: %s", got)
	}
	// Told from another day, it is the same count; then a day off that is taken away moves nothing.
	later := s.from(off, "2027-02-20")
	if later.Day != 5 || later.number(nil, "2027-02-22") != 5 {
		t.Errorf("%+v", later)
	}
	if s.has([]int{6}) || !s.has([]int{6, 2}) || (*SchoolDays)(nil).has([]int{1}) {
		t.Error("numbers beyond the count")
	}
}

func TestAfterChange(t *testing.T) {
	now := time.Date(2027, 2, 1, 9, 0, 0, 0, time.UTC) // a Monday, Day 1
	s := &SchoolDays{5, "2027-02-01", 1}
	c := &Chore{Day: "2027-02-03", SchoolDays: []int{3}}
	off := []Away{{"2027-02-02", "2027-02-02"}}
	if got := c.afterChange(s, nil, s, off, now); got != "2027-02-04" {
		t.Errorf("a day off before it: %q", got)
	}
	if got := c.afterChange(s, nil, &SchoolDays{5, "2027-02-01", 3}, nil, now); got != "2027-02-01" {
		t.Errorf("today is Day 3: %q", got)
	}
	c.DoneAt = now.UnixMilli()
	if got := c.afterChange(s, nil, &SchoolDays{5, "2027-02-01", 3}, nil, now); got != "2027-02-08" {
		t.Errorf("done today: %q", got)
	}
	c.Day = "2027-02-10" // given by hand
	if got := c.afterChange(s, nil, s, off, now); got != "" {
		t.Errorf("another day: %q", got)
	}
}

func TestChoresOnSchoolDays(t *testing.T) {
	f := setUp(t)
	school := &Repeat{Days: 7, From: "fixed", Rule: "every weekday"}
	next := func(days []int, from string) string {
		h := f.read()
		return h.SchoolDays.next(h.Holidays, days, from)
	}
	want := func(day string) {
		f.Helper()
		if c := f.find("Library"); c.Day != day {
			f.Errorf("on %s, want %s", c.Day, day)
		}
	}
	tablet := f.ari
	tablet.Shared = true
	if _, err := f.home.SetSchoolDays(ctx, tablet, 5, 1); err != errNotYours {
		f.Errorf("on the tablet: %v", err)
	}
	for _, x := range [][2]int{{1, 1}, {11, 1}, {5, 0}, {5, 6}} {
		if _, err := f.home.SetSchoolDays(ctx, f.ari, x[0], x[1]); err != errMissing {
			f.Errorf("%v: %v", x, err)
		}
	}
	f.must(f.home.SetSchoolDays(ctx, f.ari, 5, 1))
	id := f.add(ChoreInput{Title: "Library", HolderID: &f.bo, Repeat: school, SchoolDays: []int{3}})
	third := next([]int{3}, day(0))
	want(third)
	task, err := f.ari.Caller.Task(ctx, id)
	f.ok(err)
	var lists Lists
	f.ok(f.home.Store.Lists(ctx, &lists))
	if dayOf(task) != third || text(*task, lists.SchoolDay) != "3" {
		f.Errorf("in OpenTodo: %s, %v", dayOf(task), task.Fields)
	}

	// Put right: today, or the next school day, is Day 3. And back.
	undo := f.must(f.home.SetSchoolDays(ctx, f.ari, 5, 3))
	first := next([]int{3}, day(0))
	if first >= third {
		f.Fatalf("%s is not before %s", first, third)
	}
	want(first)
	f.ok(undo(ctx, f.ari))
	want(third)

	// A day off on that day moves it by one school day, and only that.
	undo = f.must(f.home.SetHolidays(ctx, f.ari, []Away{{third, third}}))
	want(next([]int{3}, day(0)))
	if f.find("Library").Day <= third {
		f.Error("still on the day off")
	}
	f.ok(undo(ctx, f.ari))
	want(third)

	// Done, it comes back on the next Day 3, and Undo brings this one back.
	back := f.must(f.home.Tick(ctx, f.ari, id, third, &f.bo, time.Time{}))
	want(next([]int{3}, addDays(third, 1)))
	f.ok(back(ctx, f.ari))
	want(third)

	// A change that does not say keeps the numbers; none takes them away.
	in := f.find("Library").input()
	in.SchoolDays, in.DoneMeans = nil, "In the bag"
	f.must(f.home.ChangeChore(ctx, f.ari, id, in))
	want(third)
	in.SchoolDays, in.Day = []int{}, day(0)
	f.must(f.home.ChangeChore(ctx, f.ari, id, in))
	if c := f.find("Library"); len(c.SchoolDays) > 0 || c.Day != day(0) {
		f.Errorf("%+v", c)
	}
	f.must(f.home.SetSchoolDays(ctx, f.ari, 0, 0))
	if f.read().SchoolDays != nil {
		f.Error("still counting")
	}
}
