package household

import (
	"strings"
	"testing"
	"time"
)

func TestNextTime(t *testing.T) {
	for _, c := range []struct {
		day    string
		yearly bool
		from   string
		want   string
	}{
		{"2018-12-26", true, "2026-12-14", "2026-12-26"},
		{"2018-12-26", true, "2026-12-26", "2026-12-26"},
		{"2018-12-26", true, "2026-12-27", "2027-12-26"},
		{"2020-02-29", true, "2026-12-14", "2027-02-28"},
		{"2020-02-29", true, "2027-03-01", "2028-02-29"},
		{"2020-02-29", true, "2028-02-28", "2028-02-29"},
		{"2028-05-01", true, "2026-12-14", "2028-05-01"},
		{"2026-12-01", false, "2026-12-14", "2026-12-01"},
	} {
		if got := nextTime(c.day, c.yearly, c.from); got != c.want {
			t.Errorf("%+v: %s", c, got)
		}
	}
	for _, c := range [][3]string{
		{"2020-02-29", "2027-02-28", "2020-02-29"},
		{"2018-12-26", "2026-12-26", "2018-12-26"},
		{"2018-12-26", "2026-12-28", "2018-12-28"}, // moved in OpenTodo
		{"", "2026-12-28", "2026-12-28"},
	} {
		if got := firstDay(c[0], c[1]); got != c[2] {
			t.Errorf("%v: %s", c, got)
		}
	}
}

func (f *fixture) dates() string {
	f.Helper()
	lines := []string{}
	for _, d := range f.read().Dates {
		line := d.Name + " " + d.Day
		if d.Birthday {
			line += " birthday of " + f.who(d.PersonID)
		} else if d.Yearly {
			line += " yearly"
		}
		lines = append(lines, line)
	}
	return strings.Join(lines, "; ")
}

func (f *fixture) wantDates(want string) {
	f.Helper()
	if got := f.dates(); got != want {
		f.Errorf("got  %s\nwant %s", got, want)
	}
}

func TestDates(t *testing.T) {
	f := setUp(t)
	people := len(f.read().People)
	born := func(years, days int) string { return time.Now().AddDate(-years, 0, days).Format(time.DateOnly) }
	there := func(id string) (title, due, rule, assignee string) {
		t.Helper()
		task, err := f.ari.Caller.Task(ctx, id)
		f.ok(err)
		return task.Title, dayOf(task), task.Recurrence, task.AssigneeID
	}
	tablet := f.ari
	tablet.Shared = true

	key := f.key()
	bos := DateInput{Birthday: true, Day: born(8, 12), PersonID: &f.bo}
	undo := f.must(f.home.AddDate(ctx, tablet, key, bos))
	f.must(f.home.AddDate(ctx, tablet, key, bos)) // sent again
	want := "Bo " + bos.Day + " birthday of Bo"
	f.wantDates(want)
	id := f.read().Dates[0].ID
	if title, due, rule, _ := there(id); title != "Bo’s birthday" || due != nextTime(bos.Day, true, day(0)) || rule == "" {
		f.Errorf("%s %s %s", title, due, rule)
	}
	if h := f.read(); len(h.People) != people || len(h.Roles) != 0 {
		f.Errorf("a date became a person: %+v", h.People)
	}

	// A new name, here and for the one who was there.
	back := f.must(f.home.ChangePerson(ctx, f.ari, f.bo, PersonInput{Name: "Bobbie"}))
	f.wantDates("Bobbie " + bos.Day + " birthday of Bobbie")
	if title, _, _, _ := there(id); title != "Bobbie’s birthday" {
		f.Error(title)
	}
	f.ok(back(ctx, f.ari))
	f.wantDates(want)

	// Into something else, and back.
	back = f.must(f.home.ChangeDate(ctx, f.sam, id, DateInput{Name: " The  sea ", Day: day(26)}))
	f.wantDates("The sea " + day(26))
	if title, due, rule, _ := there(id); title != "The sea" || due != day(26) || rule != "" {
		f.Errorf("%s %s %s", title, due, rule)
	}
	f.ok(back(ctx, f.sam))
	f.wantDates(want)
	f.must(f.home.ChangeDate(ctx, f.sam, id, DateInput{Birthday: true, Day: born(41, 30), PersonID: &f.sam.ID}))
	f.wantDates("Sam " + born(41, 30) + " birthday of Sam")
	if _, _, _, assignee := there(id); assignee != f.sam.ID {
		f.Error(assignee)
	}
	f.must(f.home.ChangeDate(ctx, f.sam, id, DateInput{Birthday: true, Day: born(70, 30), Name: "Grandma"}))
	f.wantDates("Grandma " + born(70, 30) + " birthday of anyone")
	f.ok(undo(ctx, f.ari))
	f.wantDates("")

	for name, in := range map[string]DateInput{
		"no name": {Name: " ", Day: day(1)}, "no day": {Name: "X", Day: "2026-02-30"},
		"nobody's": {Birthday: true, Day: day(1)}, "a stranger's": {Birthday: true, Day: day(1), PersonID: new(string)},
	} {
		if _, err := f.home.AddDate(ctx, f.ari, f.key(), in); err == nil {
			f.Errorf("%s: no error", name)
		}
	}
	f.wantDates("")

	// When their day is over: next year, or done.
	yearly := DateInput{Name: "Together", Day: born(12, 2), Yearly: true}
	f.must(f.home.AddDate(ctx, f.ari, f.key(), yearly))
	f.must(f.home.AddDate(ctx, f.ari, f.key(), DateInput{Name: "Play", Day: day(2)}))
	if len(f.read().Dates) != 2 {
		f.Fatal(f.dates())
	}
	f.home.Now = func() time.Time { return time.Now().AddDate(0, 0, 4) }
	f.ok(f.home.CloseDates(ctx, f.ot.Client))
	f.wantDates("Together " + yearly.Day + " yearly")
	together := f.read().Dates[0].ID
	if _, due, rule, _ := there(together); due != nextTime(yearly.Day, true, day(4)) || rule == "" {
		f.Errorf("%s %s", due, rule)
	}
	undo = f.must(f.home.RemoveDate(ctx, f.sam, together))
	f.wantDates("")
	f.ok(undo(ctx, f.sam))
	f.wantDates("Together " + yearly.Day + " yearly")

	// Without its section it is still no person.
	var lists Lists
	f.ok(f.home.Store.Lists(ctx, &lists))
	f.ok(f.ari.Caller.DeleteSection(ctx, lists.Dates))
	if h := f.read(); len(h.People) != people || len(h.Dates) != 1 {
		f.Errorf("%+v %+v", h.People, h.Dates)
	}
	f.must(f.home.AddDate(ctx, f.ari, f.key(), DateInput{Name: "Again", Day: day(9)}))
	if len(f.read().Dates) != 2 {
		f.Error(f.dates())
	}
}

func TestHasBirthday(t *testing.T) {
	ari, sam := "ari", "sam"
	h := &Household{Dates: []Date{{Day: "2018-12-21", Yearly: true, Birthday: true, PersonID: &ari}, {Day: "2026-12-22", Name: "Play"}}}
	if h.HasBirthday(ari, "2026-12-21") || !h.HasBirthday(sam, "2026-12-21") || h.HasBirthday(sam, "2026-12-22") || h.HasBirthday(sam, "2026-12-20") {
		t.Error("the wrong ones are told")
	}
}
