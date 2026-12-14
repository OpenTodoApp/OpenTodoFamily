package household

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

// published serves calendars on this computer, where a home's OpenTodo would find them on the internet.
func (f *fixture) published(calendars map[string]string) string {
	f.Helper()
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if text, ok := calendars[r.URL.Path]; ok {
			w.Header().Set("Content-Type", "text/calendar")
			_, _ = fmt.Fprint(w, text)
			return
		}
		http.NotFound(w, r)
	}))
	f.Cleanup(s.Close)
	return s.URL
}

func ics(events ...string) string {
	all := ""
	for i, e := range events {
		all += fmt.Sprintf("BEGIN:VEVENT\nUID:%d\nDTSTAMP:20260101T000000Z\n%s\nEND:VEVENT\n", i, e)
	}
	return strings.ReplaceAll("BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:test\n"+all+"END:VCALENDAR\n", "\n", "\r\n")
}

func (f *fixture) calendars(by Actor) string {
	f.Helper()
	h, err := f.home.Read(ctx, by)
	f.ok(err)
	list := []string{}
	for _, c := range h.Calendars {
		mine := ""
		if c.Mine {
			mine = " mine"
		}
		list = append(list, c.Name+" "+f.who(c.PersonID)+mine)
	}
	return strings.Join(list, ", ")
}

func (f *fixture) wantCalendars(by Actor, want string) {
	f.Helper()
	if got := f.calendars(by); got != want {
		f.Errorf("calendars: %q, want %q", got, want)
	}
}

// noCalendars skips a test on an OpenTodo from before 1.21. CI has a newer one, where that must not go unnoticed.
func noCalendars(t *testing.T) {
	t.Helper()
	if os.Getenv("CI") != "" {
		t.Fatal("this OpenTodo does not share calendars")
	}
	t.Skip("this OpenTodo does not share calendars")
}

func TestCalendars(t *testing.T) {
	f := setUp(t)
	h, today := f.home, strings.ReplaceAll(day(0), "-", "")
	if f.read().Calendars == nil {
		// An OpenTodo from before shared calendars: the home opened without them, and nobody can add one.
		if _, err := h.AddCalendar(ctx, f.ari, "https://example.com/bo.ics", CalendarInput{Name: "Bo"}); err != errCalendarsOff {
			t.Error(err)
		}
		if f.read().Events == nil {
			t.Error("no list of events")
		}
		noCalendars(t)
	}
	// Its owner can turn that off. Then the home says so instead of hiding that there is such a thing.
	reads := func(on bool) {
		f.ot.Put(t, f.ot.Ari, "/settings/calendar-feeds", map[string]any{"enabled": on})
	}
	reads(false)
	if got := f.read(); got.Calendars != nil || !got.CalendarsOff {
		t.Errorf("%+v %v", got.Calendars, got.CalendarsOff)
	}
	reads(true)
	if got := f.read(); got.Calendars == nil || got.CalendarsOff {
		t.Errorf("%+v %v", got.Calendars, got.CalendarsOff)
	}
	at := f.published(map[string]string{
		"/bo.ics": ics("SUMMARY:Dentist\nLOCATION:Via Verdi 3\nDTSTART;TZID=America/New_York:"+today+"T093000\nDTEND;TZID=America/New_York:"+today+"T100000",
			"SUMMARY:School trip\nDTSTART;VALUE=DATE:"+today+"\nDTEND;VALUE=DATE:"+strings.ReplaceAll(day(1), "-", ""),
			"SUMMARY:Medicine\nDTSTART:"+today+"T080000\nDTEND:"+today+"T080500",
			"SUMMARY:Long ago\nDTSTART:20200101T080000Z\nDTEND:20200101T090000Z"),
		"/bins.ics": ics("SUMMARY:Glass\nDTSTART;VALUE=DATE:" + today),
		"/page":     "<html>Sign in</html>",
	})

	if _, err := h.AddCalendar(ctx, f.ari, at+"/bo.ics", CalendarInput{Name: "Bo"}); err != errCalendarPrivate {
		t.Errorf("an address in the home network: %v", err)
	}
	f.ot.AllowPrivate(t)

	for address, want := range map[string]error{at + "/page": errCalendarUnread, at + "/nothing": errCalendarUnread, "ftp://example.com/a": errCalendarAddress, "": errCalendarAddress} {
		if _, err := h.AddCalendar(ctx, f.ari, address, CalendarInput{Name: "Wrong"}); err != want {
			t.Errorf("%q: got %v, want %v", address, err, want)
		}
	}
	if _, err := h.AddCalendar(ctx, f.ari, at+"/bo.ics", CalendarInput{Name: " "}); err != errEmpty {
		t.Error(err)
	}
	f.wantCalendars(f.ari, "")

	f.must(h.AddCalendar(ctx, f.ari, " "+at+"/bo.ics ", CalendarInput{Name: "School", PersonID: &f.bo}))
	removeBins := f.must(h.AddCalendar(ctx, f.sam, at+"/bins.ics", CalendarInput{Name: "Bins"}))
	f.wantCalendars(f.ari, "Bins anyone, School Bo mine")
	f.wantCalendars(f.sam, "Bins anyone mine, School Bo")

	zone, _ := time.LoadLocation("America/New_York")
	dentist, _ := time.ParseInLocation("20060102T1504", today+"T0930", zone)
	want := []string{
		"Glass  " + day(0) + " " + day(1),
		"School trip  " + day(0) + " " + day(1),
		"Medicine  " + day(0) + "T08:00 " + day(0) + "T08:05",
		"Dentist Via Verdi 3 " + dentist.UTC().Format("2006-01-02T15:04Z") + " " + dentist.Add(30*time.Minute).UTC().Format("2006-01-02T15:04Z"),
	}
	shared := f.sam
	shared.Shared = true
	for _, by := range []Actor{f.ari, f.sam, shared} {
		got, err := h.Read(ctx, by)
		f.ok(err)
		found := map[string]bool{}
		for _, e := range got.Events {
			found[strings.Join([]string{e.Title, e.Place, e.From, e.To}, " ")] = true
		}
		for _, w := range want {
			if !found[w] {
				t.Errorf("no %q in %v", w, found)
			}
		}
		if len(got.Events) != len(want) {
			t.Errorf("%d events: %v", len(got.Events), found)
		}
		if text, _ := json.Marshal(got); strings.Contains(string(text), ".ics") {
			t.Error("the address is in what a phone gets")
		}
	}

	var school, bins string
	for _, c := range f.read().Calendars {
		if c.Name == "School" {
			school = c.ID
		} else {
			bins = c.ID
		}
	}
	whose := f.must(h.ChangeCalendar(ctx, f.sam, school, CalendarInput{Name: "School", PersonID: &f.sam.ID}))
	f.wantCalendars(f.ari, "Bins anyone, School Sam mine")
	f.ok(whose(ctx, f.sam))
	f.wantCalendars(f.ari, "Bins anyone, School Bo mine")
	for what, err := range map[string]error{
		"rename Ari's":       second(h.ChangeCalendar(ctx, f.sam, school, CalendarInput{Name: "Mine"})),
		"remove Ari's":       second(h.RemoveCalendar(ctx, f.sam, school)),
		"on a shared screen": second(h.RemoveCalendar(ctx, shared, bins)),
	} {
		if err != errNotYours {
			t.Errorf("%s: %v", what, err)
		}
	}
	f.must(h.ChangeCalendar(ctx, f.ari, school, CalendarInput{Name: "Bo's school", PersonID: &f.bo}))
	back := f.must(h.RemoveCalendar(ctx, f.ari, school))
	f.wantCalendars(f.ari, "Bins anyone")
	f.ok(back(ctx, f.ari))
	f.wantCalendars(f.sam, "Bins anyone mine, Bo's school Bo")
	f.ok(removeBins(ctx, f.sam))
	f.wantCalendars(f.ari, "Bo's school Bo mine")

	// What is Ari's own stays in Ari's OpenTodo.
	f.ot.Post(t, f.ot.Ari, "/calendar-feeds/subscriptions", map[string]any{"url": at + "/bins.ics", "name": "Private"}, nil)
	f.wantCalendars(f.ari, "Bo's school Bo mine")

	// Bo gets an account, and the calendar is still Bo's; then Bo is gone, and it is nobody's.
	bo := f.ot.Join(t, "Bo")
	f.ok(h.Admit(ctx, f.ari, f.ot.Ari.Session, Admission{People: []string{bo.ID}, As: f.bo}))
	f.wantCalendars(f.ari, "Bo's school Bo mine")
	f.must(h.RemovePerson(ctx, f.ari, bo.ID))
	f.wantCalendars(f.ari, "Bo's school anyone mine")

	f.ot.Leave(t, f.ot.Sam)
	f.ok(f.home.Store.Disconnect(ctx))
	if of, err := f.home.Store.CalendarsOf(ctx); err != nil || len(of) != 0 {
		t.Error(of, err)
	}
}

func second(_ Undo, err error) error { return err }

func TestMoment(t *testing.T) {
	for _, c := range []struct {
		when   opentodo.When
		allDay bool
		want   string
	}{
		{opentodo.When{Date: "2026-12-14"}, true, "2026-12-14"},
		{opentodo.When{Date: "2026-12-14", Time: "15:30"}, false, "2026-12-14T15:30"},
		{opentodo.When{Date: "2026-12-14", Time: "15:30", TZ: "Europe/Rome"}, false, "2026-12-14T14:30Z"},
		{opentodo.When{Date: "2026-12-14", Time: "00:30", TZ: "Europe/Rome"}, false, "2026-12-13T23:30Z"},
		{opentodo.When{Date: "2026-12-14", Time: "15:30", TZ: "Nowhere/Land"}, false, "2026-12-14T15:30"},
	} {
		if got := moment(c.when, c.allDay); got != c.want {
			t.Errorf("%+v: %s, want %s", c.when, got, c.want)
		}
	}
}
