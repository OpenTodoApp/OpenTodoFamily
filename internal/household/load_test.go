package household

import (
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
)

func TestWeekFrom(t *testing.T) {
	for today, want := range map[string]string{
		"2026-12-16": "2026-12-14", // Wednesday: this week
		"2026-12-20": "2026-12-14", // Sunday: this week, that ends today
		"2026-12-21": "2026-12-14", // Monday: the week before
	} {
		d, _ := time.Parse(time.DateOnly, today)
		if got := weekFrom(d).Format(time.DateOnly); got != want {
			t.Errorf("%s: %s, want %s", today, got, want)
		}
	}
}

func TestLoad(t *testing.T) {
	f := setUp(t)
	ari, sam := f.ari.ID, f.sam.ID
	dishes := f.add(ChoreInput{Title: "Dishes", HolderID: &sam, Repeat: &Repeat{Days: 1, From: "fixed"}})
	bins := f.add(ChoreInput{Title: "Bins", HolderID: &ari})
	f.must(f.home.Tick(ctx, f.sam, dishes, day(0), &sam, time.Time{}))
	f.must(f.home.Tick(ctx, f.ari, bins, day(0), &ari, time.Time{}))
	f.must(f.home.AddShopping(ctx, f.sam, f.key(), []Entry{{Name: "Milk"}}))

	// Today's do not count yet; tomorrow they do.
	if l := f.read().Load; l == nil || len(l.Lately) != 0 {
		f.Errorf("%+v", l)
	}
	start := time.Now()
	f.home.Now = func() time.Time { return start.AddDate(0, 0, 1) }
	l := f.read().Load
	if l.Lately[sam] != 1 || l.Lately[ari] != 1 {
		f.Errorf("%+v", l.Lately)
	}

	// Who added what, when OpenTodo says it (created_by, since OpenTodo 1.25).
	var task opentodo.Task
	f.ot.Get(f.T, f.ot.Ari, "/tasks/"+bins, &task)
	if task.CreatedBy == "" {
		if l.Week != nil {
			f.Errorf("a week without knowing who added things: %+v", l.Week)
		}
		return
	}
	if l.Week == nil {
		f.Fatal("no week")
	}
	if l.Week.Thinking[ari] != 2 || l.Week.Thinking[sam] != 1 || l.Week.Doing[ari] != 1 || l.Week.Doing[sam] != 1 {
		f.Errorf("%+v", l.Week)
	}
}

func TestThanks(t *testing.T) {
	f := setUp(t)
	ari, sam := f.ari.ID, f.sam.ID
	key := f.key()
	undo := f.must(f.home.Thank(ctx, f.sam, key, ari))
	f.must(f.home.Thank(ctx, f.sam, key, ari)) // sent again
	h, err := f.home.Read(ctx, f.ari)
	f.ok(err)
	if len(h.Thanks) != 1 || h.Thanks[0].From != sam {
		f.Errorf("%+v", h.Thanks)
	}
	if h, _ := f.home.Read(ctx, f.sam); len(h.Thanks) != 0 {
		f.Errorf("%+v", h.Thanks)
	}
	tablet := f.ari
	tablet.Shared = true
	if h, _ := f.home.Read(ctx, tablet); len(h.Thanks) != 0 || h.Load != nil {
		f.Errorf("on the tablet: %+v %+v", h.Thanks, h.Load)
	}
	f.ok(undo(ctx, f.sam))
	if h, _ := f.home.Read(ctx, f.ari); len(h.Thanks) != 0 {
		f.Errorf("%+v", h.Thanks)
	}
	for _, to := range []string{sam, f.bo, "nobody"} { // oneself, someone without an account
		if _, err := f.home.Thank(ctx, f.sam, f.key(), to); err != errMissing {
			f.Error(to, err)
		}
	}
	// Gone after some days.
	f.must(f.home.Thank(ctx, f.sam, f.key(), ari))
	start := time.Now()
	f.home.Now = func() time.Time { return start.Add(9 * 24 * time.Hour) }
	if h, _ := f.home.Read(ctx, f.ari); len(h.Thanks) != 0 {
		f.Errorf("%+v", h.Thanks)
	}
	f.home.Now = time.Now

	// The week at a glance, off for the home and on again.
	undo = f.must(f.home.SetWeekCard(ctx, f.ari, false))
	if !f.read().WeekCardOff {
		f.Error("still on")
	}
	f.ok(undo(ctx, f.ari))
	if f.read().WeekCardOff {
		f.Error("still off")
	}
	if _, err := f.home.SetWeekCard(ctx, tablet, false); err == nil {
		f.Error("turned off on the tablet")
	}
}
