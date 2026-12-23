package household

import (
	"slices"
	"strings"
	"testing"
	"time"
)

func TestComesAgain(t *testing.T) {
	for _, c := range []struct {
		day   string
		every int
		from  string
		want  string
	}{
		{"2026-12-14", 7, "2026-12-14", "2026-12-14"},
		{"2026-12-14", 7, "2026-12-15", "2026-12-21"},
		{"2026-12-14", 14, "2026-12-29", "2027-01-11"},
		{"2026-10-19", 7, "2026-10-26", "2026-10-26"}, // the clocks changed in between
		{"2026-12-14", 0, "2026-12-29", "2026-12-14"},
		{"2027-01-04", 7, "2026-12-14", "2027-01-04"},
	} {
		if got := comesAgain(c.day, c.every, c.from); got != c.want {
			t.Errorf("%+v: %s", c, got)
		}
	}
}

func (f *fixture) appointments() string {
	f.Helper()
	lines := []string{}
	for _, a := range f.read().Appointments {
		names := []string{}
		for _, id := range a.People {
			names = append(names, f.who(&id))
		}
		lines = append(lines, strings.Join([]string{a.Title, a.Place, a.Day, a.Time, a.Repeat.rule(), strings.Join(names, "+")}, "|"))
	}
	return strings.Join(lines, "; ")
}

func (f *fixture) goers() string {
	f.Helper()
	lines := []string{}
	for _, c := range f.read().Chores {
		if c.Ride != nil {
			lines = append(lines, strings.Join([]string{c.Ride.Way, c.Title, c.Day, c.Repeat.rule(), f.who(c.whose())}, "|"))
		}
	}
	slices.Sort(lines)
	return strings.Join(lines, "; ")
}

func TestAppointments(t *testing.T) {
	f := setUp(t)
	people := len(f.read().People)
	want := func(appointments, goers string) {
		t.Helper()
		if got := f.appointments(); got != appointments {
			t.Errorf("got  %s\nwant %s", got, appointments)
		}
		if got := f.goers(); got != goers {
			t.Errorf("who goes: got  %s\nwant %s", got, goers)
		}
	}
	tablet := f.ari
	tablet.Shared = true

	// Swimming every week, which Ari drives to and nobody has said who fetches from.
	swimming := AppointmentInput{Title: " Swimming ", Place: "Pool", Day: day(1), Time: "17:00", Repeat: &Repeat{Days: 7, From: "fixed"}, People: []string{f.bo},
		Rides: []RideInput{{Way: "there", Title: "Drop off Bo", PersonID: &f.ari.ID}, {Way: "back", Title: "Pick up Bo"}}}
	key := f.key()
	undo := f.must(f.home.AddAppointment(ctx, tablet, key, swimming))
	f.must(f.home.AddAppointment(ctx, tablet, key, swimming)) // sent again
	first := "Swimming|Pool|" + day(1) + "|17:00|every 7 days|Bo"
	goers := "back|Pick up Bo|" + day(1) + "|every 7 days|anyone; there|Drop off Bo|" + day(1) + "|every 7 days|Ari"
	want(first, goers)
	id := f.read().Appointments[0].ID
	task, err := f.ari.Caller.Task(ctx, id)
	f.ok(err)
	if task.Due.Time != "17:00" || task.Recurrence == "" || task.Title != "Swimming" {
		t.Errorf("%+v", task)
	}
	if h := f.read(); len(h.People) != people || len(h.Dates) != 0 {
		t.Errorf("an appointment became something else: %+v %+v", h.People, h.Dates)
	}

	// A new name.
	back := f.must(f.home.ChangePerson(ctx, f.ari, f.bo, PersonInput{Name: "Bobbie"}))
	if !strings.HasSuffix(f.appointments(), "|Bobbie") {
		t.Error(f.appointments())
	}
	f.ok(back(ctx, f.ari))
	want(first, goers)

	// Another day, only once, for two people; nobody needs to be fetched.
	other := AppointmentInput{Title: "Party", Day: day(3), People: []string{f.bo, f.sam.ID}, Rides: []RideInput{{Way: "there", Title: "Bring them", PersonID: &f.sam.ID}}}
	back = f.must(f.home.ChangeAppointment(ctx, f.sam, f.key(), id, other))
	want("Party||"+day(3)+"|||Bo+Sam", "there|Bring them|"+day(3)+"||Sam")
	f.ok(back(ctx, f.sam))
	want(first, goers)
	f.settle()
	want(first, goers)

	back = f.must(f.home.RemoveAppointment(ctx, f.sam, id))
	want("", "")
	f.ok(back(ctx, f.sam))
	want(first, goers)

	for name, in := range map[string]AppointmentInput{
		"no name": {Title: " ", Day: day(1)}, "no day": {Title: "X", Day: "2026-02-30"}, "no time": {Title: "X", Day: day(1), Time: "25:00"},
		"a stranger's": {Title: "X", Day: day(1), People: []string{"x"}}, "no such way": {Title: "X", Day: day(1), Rides: []RideInput{{Way: "away", Title: "x"}}},
		"a strange repeat": {Title: "X", Day: day(1), Repeat: &Repeat{Days: 0, From: "fixed"}},
	} {
		if _, err := f.home.AddAppointment(ctx, f.ari, f.key(), in); err == nil {
			t.Errorf("%s: no error", name)
		}
	}
	if _, err := f.home.ChangeAppointment(ctx, f.ari, f.key(), "gone", other); err != errMissing {
		t.Error(err)
	}
	if _, err := f.home.RemoveAppointment(ctx, f.ari, "gone"); err != errMissing {
		t.Error(err)
	}
	want(first, goers)

	// Its day is over: the next week, with whoever goes, and the one that is once stays to be looked at.
	f.must(f.home.AddAppointment(ctx, f.ari, f.key(), AppointmentInput{Title: "Dentist", Day: day(2), Time: "9:30", People: []string{f.sam.ID}}))
	f.home.Now = func() time.Time { return time.Now().AddDate(0, 0, 4) }
	f.ok(f.home.CloseAppointments(ctx, f.ot.Client))
	f.settle()
	task, err = f.ari.Caller.Task(ctx, id)
	f.ok(err)
	if task.Due.Date != day(8) || task.Due.Time != "17:00" {
		t.Errorf("%+v", task.Due)
	}
	if got := f.appointments(); !strings.Contains(got, first) || !strings.Contains(got, "Dentist||"+day(2)+"|09:30||Sam") {
		t.Error(got)
	}
	if got, moved := f.goers(), strings.ReplaceAll(goers, day(1), day(8)); got != moved {
		t.Errorf("got  %s\nwant %s", got, moved)
	}
	f.ok(undo(ctx, f.ari))
	if got := f.goers(); got != "" {
		t.Error(got)
	}

	// Without its section it is still no person and no date.
	f.must(f.home.AddAppointment(ctx, f.ari, f.key(), AppointmentInput{Title: "Choir", Day: day(9), Time: "20:00"}))
	var lists Lists
	f.ok(f.home.Store.Lists(ctx, &lists))
	f.ok(f.ari.Caller.DeleteSection(ctx, lists.Appointments))
	if h := f.read(); len(h.People) != people || len(h.Dates) != 0 || len(h.Appointments) != 2 {
		t.Errorf("%+v %+v %+v", h.People, h.Dates, h.Appointments)
	}

	if events, err := f.home.EventsFrom(ctx, f.ari, day(-30)); err != nil || len(events) != 0 {
		t.Error(events, err)
	}
	if _, err := f.home.EventsFrom(ctx, f.ari, "soon"); err != errMissing {
		t.Error(err)
	}
}
