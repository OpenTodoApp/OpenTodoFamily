package household

import (
	"fmt"
	"slices"
	"strings"
	"testing"
	"time"
)

func TestStarsName(t *testing.T) {
	f := setUp(t)
	f.must(f.home.SetStars(ctx, f.ari, true))
	undo := f.must(f.home.SetStarsName(ctx, f.ari, "  Tokens "))
	if n := f.read().Stars.Name; n != "Tokens" {
		f.Errorf("%q", n)
	}
	if _, err := f.home.SetStarsName(ctx, f.ari, strings.Repeat("ü", 21)); err != errName {
		f.Errorf("too long: %v", err)
	}
	tablet := f.ari
	tablet.Shared = true
	if _, err := f.home.SetStarsName(ctx, tablet, "Points"); err != errNotYours {
		f.Errorf("tablet: %v", err)
	}
	f.ok(undo(ctx, f.ari))
	if n := f.read().Stars.Name; n != "" {
		f.Errorf("%q", n)
	}
}

func TestStarsWait(t *testing.T) {
	f := setUp(t)
	bo, sam := f.bo, f.sam.ID
	three := 3
	tablet := f.ari
	tablet.Shared = true
	helper := f.ari
	helper.Helper = bo
	want := func(want string) {
		f.Helper()
		s := f.read().Stars
		titles := []string{}
		for _, w := range s.Waiting {
			titles = append(titles, fmt.Sprintf("%s %d", w.Title, w.Stars))
		}
		slices.Sort(titles)
		if got := fmt.Sprintf("Bo %d, waiting %v", s.Total[bo], titles); got != want {
			f.Errorf("%s, want %s", got, want)
		}
	}
	idOf := func(title string) string {
		f.Helper()
		for _, w := range f.read().Stars.Waiting {
			if w.Title == title {
				return w.ID
			}
		}
		f.Fatalf("%s does not wait", title)
		return ""
	}

	if _, err := f.home.SetStarsWait(ctx, f.ari, []string{bo}); err != errMissing {
		f.Errorf("without stars: %v", err)
	}
	f.must(f.home.SetStars(ctx, f.ari, true))
	if _, err := f.home.SetStarsWait(ctx, f.ari, []string{bo, f.ari.ID}); err != errNotYours {
		f.Errorf("oneself: %v", err)
	}
	if _, err := f.home.SetStarsWait(ctx, tablet, []string{bo}); err != errNotYours {
		f.Errorf("on the tablet: %v", err)
	}
	f.must(f.home.SetStarsWait(ctx, f.ari, []string{bo}))

	// On the tablet Bo's wait; the chore is done and goes on. Ticked by Ari, or done by Sam, nothing waits.
	table := f.add(ChoreInput{Title: "Table", HolderID: &bo, Repeat: daily, Stars: &three})
	f.must(f.home.Tick(ctx, tablet, table, day(0), &bo, time.Time{}))
	want("Bo 0, waiting [Table 3]")
	if d := f.find("Table").Day; d != day(1) {
		f.Errorf("the next day: %s", d)
	}
	f.must(f.home.Tick(ctx, f.ari, table, day(1), &bo, time.Time{}))
	want("Bo 3, waiting [Table 3]")
	cat := f.add(ChoreInput{Title: "Cat", HolderID: &sam})
	f.must(f.home.Tick(ctx, tablet, cat, day(0), &sam, time.Time{}))
	want("Bo 3, waiting [Table 3]")

	// Nobody says yes on the tablet, with a helper's link, or while their own wait.
	for name, by := range map[string]Actor{"tablet": tablet, "helper": helper} {
		if _, err := f.home.Confirm(ctx, by, []string{idOf("Table")}); err != errNotYours {
			f.Errorf("%s: %v", name, err)
		}
		if _, err := f.home.NotYet(ctx, by, idOf("Table")); err != errNotYours {
			f.Errorf("%s: %v", name, err)
		}
	}
	f.must(f.home.SetStarsWait(ctx, f.ari, []string{bo, sam}))
	if _, err := f.home.Confirm(ctx, f.sam, []string{idOf("Table")}); err != errNotYours {
		f.Errorf("Sam: %v", err)
	}
	if _, err := f.home.SetStarsWait(ctx, f.sam, nil); err != errNotYours {
		f.Errorf("Sam lets themselves off: %v", err)
	}
	f.must(f.home.SetStarsWait(ctx, f.ari, []string{bo}))

	// Yes, taken back, and yes again; twice is once.
	yes := []string{idOf("Table")}
	undo := f.must(f.home.Confirm(ctx, f.sam, yes))
	want("Bo 6, waiting []")
	f.ok(undo(ctx, f.sam))
	want("Bo 3, waiting [Table 3]")
	f.must(f.home.Confirm(ctx, f.sam, yes))
	f.must(f.home.Confirm(ctx, f.ari, yes))
	want("Bo 6, waiting []")

	// Not yet, for one that does not repeat: open again for Bo, and Undo makes it done.
	bag := f.add(ChoreInput{Title: "Bag", Stars: &three})
	f.must(f.home.Tick(ctx, helper, bag, day(0), &bo, time.Time{}))
	want("Bo 6, waiting [Bag 3]")
	undo = f.must(f.home.NotYet(ctx, f.ari, idOf("Bag")))
	want("Bo 6, waiting []")
	if c := f.find("Bag"); c.HolderID == nil || *c.HolderID != bo {
		f.Errorf("bag: %+v", c)
	}
	f.ok(undo(ctx, f.ari))
	want("Bo 6, waiting [Bag 3]")

	// Whoever is no longer among them gets what waited.
	undo = f.must(f.home.SetStarsWait(ctx, f.ari, nil))
	want("Bo 9, waiting []")
	f.ok(undo(ctx, f.ari))
	want("Bo 6, waiting [Bag 3]")
}

func TestNotYetForWhatRepeats(t *testing.T) {
	f := setUp(t)
	bo, sam := f.bo, f.sam.ID
	tablet := f.ari
	tablet.Shared = true
	f.must(f.home.SetStars(ctx, f.ari, true))
	f.must(f.home.SetStarsWait(ctx, f.ari, []string{bo}))
	want := func(title, day, whose string, waiting int) {
		f.Helper()
		c, h := f.find(title), f.read()
		if who := h.person(*c.whose()).Name; c.Day != day || who != whose || len(h.Stars.Waiting) != waiting {
			f.Errorf("%s: %s for %s, %d waiting; want %s for %s, %d", title, c.Day, who, len(h.Stars.Waiting), day, whose, waiting)
		}
	}
	notYet := func() Undo { f.Helper(); return f.must(f.home.NotYet(ctx, f.ari, f.read().Stars.Waiting[0].ID)) }

	// In turns: it was Bo's, and is again; then Sam's.
	bins := f.add(ChoreInput{Title: "Bins", HolderID: &bo, Repeat: daily, Turns: []string{bo, sam}})
	f.must(f.home.Tick(ctx, tablet, bins, day(0), &bo, time.Time{}))
	want("Bins", day(1), "Sam", 1)
	undo := notYet()
	want("Bins", day(0), "Bo", 0)
	f.ok(undo(ctx, f.ari))
	want("Bins", day(1), "Sam", 1)
	notYet()
	want("Bins", day(0), "Bo", 0)
	f.must(f.home.Tick(ctx, f.ari, bins, day(0), &bo, time.Time{}))
	want("Bins", day(1), "Sam", 0)

	// Usually Sam's, done by Bo: Bo's for that day only.
	dog := f.add(ChoreInput{Title: "Dog", HolderID: &sam, Repeat: daily})
	f.must(f.home.Tick(ctx, tablet, dog, day(0), &bo, time.Time{}))
	want("Dog", day(1), "Sam", 1)
	notYet()
	want("Dog", day(0), "Bo", 0)
	f.must(f.home.Tick(ctx, f.ari, dog, day(0), &bo, time.Time{}))
	want("Dog", day(1), "Sam", 0)

	// Done again since: only the day goes.
	bed := f.add(ChoreInput{Title: "Bed", HolderID: &bo, Repeat: daily})
	f.must(f.home.Tick(ctx, tablet, bed, day(0), &bo, time.Time{}))
	f.must(f.home.Tick(ctx, f.ari, bed, day(1), &bo, time.Time{}))
	want("Bed", day(2), "Bo", 1)
	undo = notYet()
	want("Bed", day(2), "Bo", 0)
	f.ok(undo(ctx, f.ari))
	want("Bed", day(2), "Bo", 1)

	// Undo of a tick leaves no word behind.
	undo = f.must(f.home.Tick(ctx, tablet, bed, day(2), &bo, time.Time{}))
	want("Bed", day(3), "Bo", 2)
	f.ok(undo(ctx, tablet))
	want("Bed", day(2), "Bo", 1)
}
