package household

import (
	"fmt"
	"testing"
	"time"
)

func TestStarsByHand(t *testing.T) {
	f := setUp(t)
	bo := f.bo
	tablet, helper := f.ari, f.ari
	tablet.Shared, helper.Helper = true, bo
	want := func(want string) {
		f.Helper()
		h := f.read()
		if got := fmt.Sprintf("%d %d %d, %d taken, %d done, %d open", h.Stars.Week[bo], h.Stars.Month[bo], h.Stars.Total[bo], len(h.Stars.Taken), len(h.Completions), len(h.Chores)); got != want {
			f.Errorf("%s, want %s", got, want)
		}
	}
	refused := func(what string, want error, by Actor, person string, n int, why string) {
		f.Helper()
		if _, err := f.home.GiveStars(ctx, by, f.key(), person, n, why); err != want {
			f.Errorf("%s: %v, want %v", what, err, want)
		}
	}
	refused("without stars", errMissing, f.ari, bo, 2, "Dishwasher")
	f.must(f.home.SetStars(ctx, f.ari, true))
	refused("on the tablet", errNotYours, tablet, bo, 2, "Dishwasher")
	refused("with a helper's link", errNotYours, helper, bo, 2, "Dishwasher")
	refused("without a word", errEmpty, f.ari, bo, 2, "  ")
	refused("none", errMissing, f.ari, bo, 0, "Dishwasher")
	refused("too many", errMissing, f.ari, bo, 11, "Dishwasher")
	refused("to nobody", errMissing, f.ari, "nobody", 1, "Dishwasher")
	refused("more than there are", errFewStars, f.ari, bo, -1, "Counted twice")

	key := f.key()
	f.must(f.home.GiveStars(ctx, f.sam, key, bo, 3, "Emptied  the dishwasher"))
	f.must(f.home.GiveStars(ctx, f.sam, key, bo, 3, "Emptied  the dishwasher")) // sent again
	want("3 3 3, 0 taken, 1 done, 0 open")
	if c := f.read().Completions[0]; c.Title != "Emptied the dishwasher" || c.PersonID == nil || *c.PersonID != bo || c.Day != day(0) {
		f.Errorf("%+v", c)
	}
	done := f.read().Load.Lately[bo]

	undo := f.must(f.home.GiveStars(ctx, f.ari, f.key(), bo, -2, "Counted twice"))
	want("1 1 1, 1 taken, 1 done, 0 open")
	if got := f.read().Stars.Taken[0]; got.Title != "Counted twice" || got.Stars != 2 || got.PersonID != bo {
		f.Errorf("%+v", got)
	}
	if f.read().Load.Lately[bo] != done {
		f.Error("taking back counts as work")
	}
	f.ok(undo(ctx, f.ari))
	want("3 3 3, 0 taken, 1 done, 0 open")

	// With rewards on, only what is left to spend can be taken.
	time.Sleep(5 * time.Millisecond)
	f.must(f.home.SetRewards(ctx, f.ari, true))
	refused("from before rewards", errFewStars, f.ari, bo, -1, "Counted twice")
	f.must(f.home.GiveStars(ctx, f.ari, f.key(), bo, 2, "Swept the stairs"))
	f.must(f.home.GiveStars(ctx, f.ari, f.key(), bo, -1, "It was one"))
	if left := f.read().Rewards.Left[bo]; left != 1 {
		f.Errorf("%d left", left)
	}
	f.must(f.home.SetStarsWait(ctx, f.ari, []string{f.sam.ID}))
	refused("whose own wait", errNotYours, f.sam, bo, 1, "Dishwasher")
}
