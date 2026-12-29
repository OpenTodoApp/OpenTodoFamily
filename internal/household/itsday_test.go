package household

import (
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

func TestOnItsDay(t *testing.T) {
	l := Lists{Holidays: "holidays", SchoolDay: "school", Missed: "missed", Season: "season"}
	s := &source{
		holidays:   []Away{{"2027-02-05", "2027-02-05"}, {"2027-02-15", "2027-02-19"}},
		schoolDays: &SchoolDays{5, "2027-02-04", 4}, // Thursday 4 February is Day 4
	}
	over, school := map[string]any{"missed": "is over"}, map[string]any{"missed": "is over", "holidays": "left out"}
	months := func(m string) map[string]any { return map[string]any{"season": m} }
	for _, x := range []struct {
		name, rule       string
		fields           map[string]any
		day, today, want string
	}{
		{"a missed day waits", "every day", nil, "2027-02-01", "2027-02-03", "2027-02-01"},
		{"unless it is over", "every day", over, "2027-02-01", "2027-02-03", "2027-02-03"},
		{"today is not missed", "every day", over, "2027-02-03", "2027-02-03", "2027-02-03"},
		{"nor is a day to come", "every day", over, "2027-02-04", "2027-02-03", "2027-02-04"},
		{"a week keeps its weekday", "every week", over, "2027-02-01", "2027-02-03", "2027-02-08"},
		{"Friday's is not for Saturday", "every weekday", over, "2027-02-12", "2027-02-13", "2027-02-15"},
		{"and not for the holidays", "every weekday", school, "2027-02-12", "2027-02-13", "2027-02-22"},
		{"by the day it was done, it waits", "every 3 days after completion", over, "2027-02-01", "2027-02-03", "2027-02-01"},
		{"a month waits", "every month", over, "2027-02-01", "2027-02-03", "2027-02-01"},
		{"no repeat, no other day", "", over, "2027-02-01", "2027-02-03", "2027-02-01"},
		{"a numbered day waits", "every weekday", map[string]any{"school": "3"}, "2027-02-03", "2027-02-04", "2027-02-03"},
		{"or is over", "every weekday", map[string]any{"school": "3", "missed": "x"}, "2027-02-03", "2027-02-04", "2027-02-11"},
		{"a numbered day in the holidays", "every weekday", map[string]any{"school": "4"}, "2027-02-12", "2027-02-15", "2027-02-26"},
		{"in its months", "every 14 days", months("4-10"), "2027-04-05", "2027-04-05", "2027-04-05"},
		{"after them, the next year", "every 14 days", months("4-10"), "2026-10-26", "2026-11-02", "2027-04-12"},
		{"over New Year", "every day", months("11 - 2"), "2027-03-01", "2027-02-28", "2027-11-01"},
		{"one month", "every month", months("5-5"), "2027-06-10", "2027-06-01", "2028-05-01"},
		{"months that are none", "every day", months("13-2"), "2027-06-10", "2027-06-01", "2027-06-10"},
	} {
		got, moved, missed := s.onItsDay(opentodo.Task{Due: &opentodo.Due{Date: x.day}, Recurrence: x.rule, Fields: x.fields}, l, x.today)
		if got.Due.Date != x.want || moved != (x.want != x.day) || missed && !moved {
			t.Errorf("%s: %s, want %s (moved %v, missed %v)", x.name, got.Due.Date, x.want, moved, missed)
		}
	}
}

func (f *fixture) wantDay(title, day string) {
	f.Helper()
	if c := f.find(title); c == nil || c.Day != day {
		f.Errorf("%s: %+v, want %s", title, c, day)
	}
}

func TestMissedOver(t *testing.T) {
	f := setUp(t)
	yes := true
	yesterday := day(-1)
	cat := f.add(ChoreInput{Title: "Cat", Day: yesterday, HolderID: &f.bo, Repeat: daily, MissedOver: &yes, Steps: []string{"Bowl", "Water"}})
	f.add(ChoreInput{Title: "Bins", Day: yesterday, Repeat: daily})
	f.wantDay("Cat", day(0))
	f.wantDay("Bins", yesterday)
	task, err := f.ari.Caller.Task(ctx, cat)
	f.ok(err)
	if dayOf(task) != day(0) || f.find("Cat").DoneAt != 0 {
		f.Errorf("in OpenTodo: %+v", task.Due)
	}

	// Seen before midnight and ticked after it: it is today's, once, and Undo brings today's back.
	undo := f.must(f.home.Tick(ctx, f.ari, cat, yesterday, &f.bo, time.Time{}))
	f.wantDay("Cat", day(1))
	f.ok(undo(ctx, f.ari))
	f.wantDay("Cat", day(0))

	// Ticked yesterday without a network, and heard of today: yesterday is done, and today is still to do.
	before := time.Now().AddDate(0, 0, -1)
	undo = f.must(f.home.Tick(ctx, f.ari, cat, yesterday, &f.bo, before))
	f.wantDay("Cat", day(0))
	if c := f.read().Completions; len(c) != 1 || c[0].Day != yesterday || *c[0].PersonID != f.bo {
		f.Errorf("%+v", c)
	}
	f.must(f.home.Tick(ctx, f.ari, cat, yesterday, &f.bo, before)) // the same, from another phone
	if n := len(f.read().Completions); n != 1 {
		f.Errorf("%d days done", n)
	}
	f.ok(undo(ctx, f.ari))
	f.wantDay("Cat", day(0))
	if n := len(f.read().Completions); n != 0 {
		f.Errorf("%d days done", n)
	}

	// The steps of a day that is over begin again, also when one of them is the first thing ticked.
	f.must(f.home.TickStep(ctx, f.ari, cat, day(0), "Bowl", true))
	f.later(1)
	if s := f.find("Cat").Steps; s[0].Done {
		f.Errorf("%+v", s)
	}
	f.must(f.home.TickStep(ctx, f.ari, cat, day(1), "Bowl", true))
	if s := f.find("Cat").Steps; !s[0].Done || s[1].Done {
		f.Errorf("%+v", s)
	}
	f.must(f.home.Tick(ctx, f.ari, cat, day(1), &f.bo, time.Time{}))
	f.wantDay("Cat", day(2))

	// A change that does not say keeps it; one that says no lets it wait again.
	in := f.find("Cat").input()
	in.MissedOver, in.Title = nil, "Feed the cat"
	f.must(f.home.ChangeChore(ctx, f.ari, cat, in))
	no := false
	if !f.find("Feed the cat").MissedOver {
		f.Error("forgotten")
	}
	in.MissedOver = &no
	f.must(f.home.ChangeChore(ctx, f.ari, cat, in))
	f.later(4)
	f.wantDay("Feed the cat", day(2))
}

func TestMissedTurn(t *testing.T) {
	f := setUp(t)
	yes := true
	sam := f.sam.ID
	id := f.add(ChoreInput{Title: "Table", Day: day(-1), HolderID: &f.bo, Turns: []string{f.bo, sam}, Repeat: daily, MissedOver: &yes})
	if c := f.find("Table"); c.Day != day(0) || *whoseIs(c) != f.bo {
		f.Errorf("missed, it is still their turn: %+v", c)
	}
	f.must(f.home.Tick(ctx, f.ari, id, day(-1), &f.bo, time.Now().AddDate(0, 0, -1)))
	if c := f.find("Table"); c.Day != day(0) || *whoseIs(c) != sam {
		f.Errorf("done in time, it is the next one's: %+v", c)
	}
}

func whoseIs(c *Chore) *string { return c.whose() }

func TestSeasonAndDaypart(t *testing.T) {
	f := setUp(t)
	month := int(time.Now().Month())
	next := month%12 + 1
	evening := "evening"
	id := f.add(ChoreInput{Title: "Lawn", Repeat: daily, Season: &Season{next, next}, Daypart: &evening})
	y, m, _ := time.Now().Date()
	first := time.Date(y, m+1, 1, 0, 0, 0, 0, time.UTC).Format(time.DateOnly)
	f.wantDay("Lawn", first)
	c := f.find("Lawn")
	if c.Season == nil || *c.Season != (Season{next, next}) || c.Daypart != evening {
		f.Errorf("%+v", c)
	}
	in := c.input()
	in.Season, in.Daypart, in.Day = nil, nil, day(0)
	f.must(f.home.ChangeChore(ctx, f.ari, id, in))
	if c := f.find("Lawn"); c.Season == nil || c.Daypart != evening || c.Day != first {
		f.Errorf("forgotten: %+v", c)
	}
	any := ""
	in.Season, in.Daypart = &Season{}, &any
	undo := f.must(f.home.ChangeChore(ctx, f.ari, id, in))
	if c := f.find("Lawn"); c.Season != nil || c.Daypart != "" || c.Day != day(0) {
		f.Errorf("not taken away: %+v", c)
	}
	f.ok(undo(ctx, f.ari))
	if c := f.find("Lawn"); c.Season == nil || c.Daypart != evening || c.Day != first {
		f.Errorf("not back: %+v", c)
	}
	night := "night"
	for _, in := range []ChoreInput{{Title: "x", Repeat: daily, Season: &Season{0, 4}}, {Title: "x", Daypart: &night}} {
		if _, err := f.home.AddChore(ctx, f.ari, f.key(), in); err != errMissing {
			f.Errorf("%+v: %v", in, err)
		}
	}
}

func TestNoYes(t *testing.T) {
	f := setUp(t)
	f.must(f.home.SetStars(ctx, f.ari, true))
	f.must(f.home.SetStarsWait(ctx, f.ari, []string{f.bo}))
	tablet := f.ari
	tablet.Shared = true
	yes := true
	teeth := f.add(ChoreInput{Title: "Teeth", HolderID: &f.bo, Repeat: daily, NoYes: &yes})
	bed := f.add(ChoreInput{Title: "Bed", HolderID: &f.bo, Repeat: daily})
	undo := f.must(f.home.Tick(ctx, tablet, teeth, day(0), &f.bo, time.Time{}))
	f.must(f.home.Tick(ctx, tablet, bed, day(0), &f.bo, time.Time{}))
	if s := f.read().Stars; s.Total[f.bo] != 1 || len(s.Waiting) != 1 || s.Waiting[0].Title != "Bed" {
		f.Errorf("%+v", s)
	}
	if !f.find("Teeth").NoYes || f.find("Bed").NoYes {
		f.Error("the next day forgot it")
	}
	f.ok(undo(ctx, tablet))
	if s := f.read().Stars; s.Total[f.bo] != 0 || !f.find("Teeth").NoYes {
		f.Errorf("undone: %+v", s)
	}
}
