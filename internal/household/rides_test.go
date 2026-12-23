package household

import (
	"strings"
	"testing"
	"time"
)

func TestShifted(t *testing.T) {
	rome, err := time.LoadLocation("Europe/Rome")
	if err != nil {
		t.Fatal(err)
	}
	for _, c := range []struct{ day, then, now, want string }{
		{"2026-12-14", "2026-12-14T15:30", "2026-12-14T17:00", "2026-12-14"},
		{"2026-12-14", "2026-12-14T15:30", "2026-12-16T09:00", "2026-12-16"},
		{"2026-12-31", "2026-12-31", "2027-01-02", "2027-01-02"},
		{"2026-12-16", "2026-12-16", "2026-12-14", "2026-12-14"},
		{"2026-12-14", "2026-12-14T14:30Z", "2026-12-14T23:30Z", "2026-12-15"}, // past midnight in Rome
		{"2027-03-27", "2027-03-27T14:00Z", "2027-03-28T13:00Z", "2027-03-28"}, // a day of 23 hours between
	} {
		if got, err := shifted(c.day, c.then, c.now, rome); err != nil || got != c.want {
			t.Errorf("%+v: %s %v", c, got, err)
		}
	}
	if _, err := shifted("2026-12-14", "soon", "2026-12-14", rome); err == nil {
		t.Error("read a day in nonsense")
	}
}

func TestRides(t *testing.T) {
	f := setUp(t)
	if f.read().Calendars == nil {
		noCalendars(t)
	}
	dentist := func(offset int) string {
		on := strings.ReplaceAll(day(offset), "-", "")
		return ics("SUMMARY:Dentist\nDTSTART:" + on + "T153000\nDTEND:" + on + "T160000")
	}
	calendars := map[string]string{"/bo.ics": dentist(1)}
	at := f.published(calendars)
	f.ot.AllowPrivate(t)
	f.must(f.home.AddCalendar(ctx, f.ari, at+"/bo.ics", CalendarInput{Name: "Bo", PersonID: &f.bo}))
	event := f.read().Events[0].ID
	set := func(by Actor, rides ...RideInput) Undo {
		t.Helper()
		return f.must(f.home.SetRides(ctx, by, f.key(), event, rides, nil))
	}
	there := func(p *string) RideInput { return RideInput{"there", "Drop off Bo", day(1), p} }
	back := func(p *string) RideInput { return RideInput{"back", "Pick up Bo", day(1), p} }
	rides := func() string {
		list := []string{}
		for _, c := range f.read().Chores {
			if c.Ride == nil || c.Ride.EventID != event {
				t.Errorf("%s is for no appointment", c.Title)
				continue
			}
			list = append(list, c.Ride.Way+" "+c.Day+" "+f.who(c.whose()))
		}
		return strings.Join(list, ", ")
	}
	want := func(want string) {
		t.Helper()
		if got := rides(); got != want {
			t.Errorf("got %q, want %q", got, want)
		}
	}

	undo := set(f.sam, there(&f.ari.ID), back(nil))
	want("there " + day(1) + " Ari, back " + day(1) + " anyone")
	f.ok(undo(ctx, f.sam))
	want("")

	set(f.sam, there(&f.ari.ID), back(nil))
	id := f.find("Drop off Bo").ID
	undo = set(f.ari, there(&f.bo)) // someone without an account, and nobody needs to fetch them
	want("there " + day(1) + " Bo")
	if f.find("Drop off Bo").ID != id {
		t.Error("another chore instead of the same one")
	}
	f.ok(undo(ctx, f.ari))
	want("there " + day(1) + " Ari, back " + day(1) + " anyone")

	if _, err := f.home.SetRides(ctx, f.ari, f.key(), "gone", nil, nil); err != errMissing {
		t.Error(err)
	}
	if _, err := f.home.SetRides(ctx, f.ari, f.key(), event, []RideInput{{Way: "away", Title: "x", Day: day(1)}}, nil); err != errMissing {
		t.Error(err)
	}

	// The calendar changes, and the chores with it; the one that someone moved stays. A restart forgets nothing.
	calendar := f.read().Calendars[0].ID
	moves := func(offset int) {
		t.Helper()
		calendars["/bo.ics"] = dentist(offset)
		f.ot.Post(t, f.ot.Ari, "/calendar-feeds/subscriptions/"+calendar+"/refresh", map[string]any{}, nil)
		for range 100 {
			if strings.HasPrefix(f.read().Events[0].From, day(offset)) {
				event = f.read().Events[0].ID // another one, as it begins at another time
				f.settle()
				return
			}
			time.Sleep(50 * time.Millisecond)
		}
		t.Fatal("the calendar was not read again")
	}
	f.open()
	moves(3)
	want("there " + day(3) + " Ari, back " + day(3) + " anyone")
	pick := f.find("Pick up Bo")
	in := pick.input()
	in.Day = day(5)
	f.must(f.home.ChangeChore(ctx, f.ari, pick.ID, in))
	moves(2)
	want("there " + day(2) + " Ari, back " + day(5) + " anyone")
	f.settle()
	want("there " + day(2) + " Ari, back " + day(5) + " anyone")

	// Whoever is quicker than that does not make a second pair.
	calendars["/bo.ics"] = dentist(4)
	f.ot.Post(t, f.ot.Ari, "/calendar-feeds/subscriptions/"+calendar+"/refresh", map[string]any{}, nil)
	event = f.read().Events[0].ID
	set(f.sam, there(&f.bo), back(nil))
	f.settle()
	want("there " + day(4) + " Bo, back " + day(5) + " anyone")

	// One of a series is called off: its chores do not go to the next one.
	calendars["/bo.ics"] = strings.Replace(dentist(1), "SUMMARY:", "RRULE:FREQ=WEEKLY;COUNT=5\r\nSUMMARY:", 1)
	f.ot.Post(t, f.ot.Ari, "/calendar-feeds/subscriptions/"+calendar+"/refresh", map[string]any{}, nil)
	f.must(f.home.SetRides(ctx, f.ari, f.key(), f.read().Events[0].ID, []RideInput{{"there", "Swimming", day(1), nil}}, nil))
	off := strings.ReplaceAll(day(1), "-", "") + "T153000"
	calendars["/bo.ics"] = strings.Replace(calendars["/bo.ics"], "SUMMARY:", "EXDATE:"+off+"\r\nSUMMARY:", 1)
	f.ot.Post(t, f.ot.Ari, "/calendar-feeds/subscriptions/"+calendar+"/refresh", map[string]any{}, nil)
	f.settle()
	if got := f.find("Swimming"); got.Day != day(1) {
		t.Errorf("went along to %s", got.Day)
	}

	f.ok(f.home.Store.Disconnect(ctx))
	if all, err := f.home.Store.Rides(ctx); err != nil || len(all) != 0 {
		t.Error(all, err)
	}
}
