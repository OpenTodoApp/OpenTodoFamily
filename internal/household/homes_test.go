package household

import (
	"cmp"
	"errors"
	"reflect"
	"strconv"
	"testing"
)

func TestStayInWords(t *testing.T) {
	h := Homes{"Mill Lane 12", "River Street"}
	for _, c := range []struct {
		stay  Stay
		words string
	}{
		{Stay{Home: "a"}, "Mill Lane 12"},
		{Stay{First: "b", From: "2026-12-21", Runs: []int{7, 7}}, "River Street/Mill Lane 12 7/7 2026-12-21"},
		{Stay{First: "a", From: "2026-12-21", Runs: []int{2, 2, 3, 2, 2, 3}, Changes: []StayChange{{"2026-12-24", "2026-12-31", "b"}}},
			"Mill Lane 12/River Street 2/2/3/2/2/3 2026-12-21; River Street 2026-12-24 – 2026-12-31"},
		{Stay{Changes: []StayChange{{"2026-12-24", "2026-12-24", "a"}}}, "Mill Lane 12 2026-12-24 – 2026-12-24"},
	} {
		if got := c.stay.written(h); got != c.words {
			t.Errorf("%q, not %q", got, c.words)
		}
		if got := stayIn(c.words, h); got == nil || !reflect.DeepEqual(*got, c.stay) {
			t.Errorf("%q: %+v", c.words, got)
		}
	}
	for _, words := range []string{"", "Elsewhere", "Mill Lane 12/River Street 7 2026-12-21", "Mill Lane 12/River Street 7/0 2026-12-21",
		"Mill Lane 12/Elsewhere 7/7 2026-12-21", "River Street 2026-12-31 – 2026-12-24", "Mill Lane 12/River Street 7/7 2026-13-21"} {
		if got := stayIn(words, h); got != nil {
			t.Errorf("%q: %+v", words, got)
		}
	}
}

func TestTwoHomes(t *testing.T) {
	f := setUp(t)
	weeks := Stay{First: "a", From: day(-3), Runs: []int{7, 7}, Changes: []StayChange{{day(-90), day(-80), "b"}, {day(1), day(2), "b"}}}
	kept := weeks
	kept.Changes = weeks.Changes[1:]
	stay := func(name string) *Stay { f.Helper(); return f.read().named(name).Stay }

	if f.read().Homes != nil {
		t.Error("two homes without asking")
	}
	if _, err := f.home.SetStay(ctx, f.ari, f.bo, weeks); !errors.Is(err, errMissing) {
		t.Error("one home, and still:", err)
	}
	for _, h := range []Homes{{"Mill Lane", " mill lane"}, {"", "B"}, {"A/B", "C"}, {"A", "B; C"}} {
		if _, err := f.home.SetHomes(ctx, f.ari, &h); err == nil {
			t.Errorf("%+v was taken", h)
		}
	}
	on := f.must(f.home.SetHomes(ctx, f.ari, &Homes{"Mill Lane", "River Street"}))
	if h := f.read(); h.Homes == nil || *h.Homes != (Homes{"Mill Lane", "River Street"}) || h.named("Bo").Stay != nil {
		t.Errorf("%+v", h.Homes)
	}

	f.must(f.home.SetStay(ctx, f.ari, f.ari.ID, Stay{Home: "a"}))
	f.must(f.home.SetStay(ctx, f.ari, f.sam.ID, Stay{Home: "b"}))
	undo := f.must(f.home.SetStay(ctx, f.ari, f.bo, weeks))
	if got := stay("Bo"); got == nil || !reflect.DeepEqual(*got, kept) {
		t.Errorf("Bo: %+v", got)
	}
	if got := stay("Sam"); got == nil || got.Home != "b" {
		t.Errorf("Sam: %+v", got)
	}
	f.ok(undo(ctx, f.ari))
	if got := stay("Bo"); got != nil {
		t.Errorf("after Undo: %+v", got)
	}
	f.must(f.home.SetStay(ctx, f.ari, f.bo, weeks))

	// Other names, on everyone's entry, and back.
	undo = f.must(f.home.SetHomes(ctx, f.ari, &Homes{"The hill", "River Street"}))
	if h := f.read(); h.Homes.A != "The hill" || !reflect.DeepEqual(*h.named("Bo").Stay, kept) || h.named("Ari").Stay.Home != "a" {
		t.Errorf("renamed: %+v %+v", h.Homes, h.named("Bo").Stay)
	}
	f.ok(undo(ctx, f.ari))
	if h := f.read(); h.Homes.A != "Mill Lane" || !reflect.DeepEqual(*h.named("Bo").Stay, kept) {
		t.Errorf("back: %+v %+v", h.Homes, h.named("Bo").Stay)
	}

	// Off: nothing of it is left to see. On again: all of it is there.
	undo = f.must(f.home.SetHomes(ctx, f.ari, nil))
	if h := f.read(); h.Homes != nil || h.named("Bo").Stay != nil {
		t.Errorf("off: %+v", h.Homes)
	}
	f.ok(undo(ctx, f.ari))
	if got := stay("Bo"); got == nil || !reflect.DeepEqual(*got, kept) {
		t.Errorf("on again: %+v", got)
	}

	helper := f.ari
	helper.Helper = f.bo
	seen, err := f.home.Read(ctx, helper)
	if err != nil || seen.Homes != nil || seen.named("Bo").Stay != nil {
		t.Errorf("a helper's link: %+v %v", seen, err)
	}

	screen := Actor{ID: f.ari.ID, Caller: f.ari.Caller, Shared: true}
	if _, err := f.home.SetHomes(ctx, screen, nil); !errors.Is(err, errNotYours) {
		t.Error(err)
	}
	if _, err := f.home.SetStay(ctx, screen, f.bo, Stay{}); !errors.Is(err, errNotYours) {
		t.Error(err)
	}
	if _, err := f.home.SetStay(ctx, f.ari, f.bo, Stay{Home: "a", Runs: []int{7, 7}}); !errors.Is(err, errMissing) {
		t.Error(err)
	}
	f.ok(on(ctx, f.ari))
	if f.read().Homes != nil {
		t.Error("still two homes")
	}
}

func TestWhereSomeoneIs(t *testing.T) {
	for _, c := range []struct {
		stay *Stay
		want string // from 2026-12-20, a day before the rhythm begins
	}{
		{nil, "--------"},
		{&Stay{Home: "b"}, "bbbbbbbb"},
		{&Stay{From: "2026-12-21", First: "a", Runs: []int{2, 2, 3, 2, 2, 3}}, "baabbaaa"},
		{&Stay{From: "2026-12-21", First: "a", Runs: []int{7, 7}, Changes: []StayChange{{"2026-12-22", "2026-12-23", "b"}}}, "babbaaaa"},
		{&Stay{Changes: []StayChange{{"2026-12-21", "2026-12-21", "b"}}}, "-b------"},
	} {
		got := ""
		for i := range len(c.want) {
			got += cmp.Or(c.stay.homeOn("2026-12-"+strconv.Itoa(20+i)), "-")
		}
		if got != c.want {
			t.Errorf("%+v: %s, not %s", c.stay, got, c.want)
		}
	}
}

func TestRoomsOfTwoHomes(t *testing.T) {
	f := setUp(t)
	sam, now := f.sam.ID, day(0)
	daily := &Repeat{Days: 1, From: "fixed"}
	hill, river := "a", "b"
	f.must(f.home.AddRooms(ctx, f.ari, f.key(), []Room{{Name: "Bath", HolderIDs: []string{}}}))
	bath := f.read().Areas[0].ID
	change := func(home *string) (Undo, error) { return f.home.ChangeArea(ctx, f.ari, bath, "Bath", "Tiles", home) }
	if _, err := change(&hill); !errors.Is(err, errMissing) {
		t.Error("one home, and still:", err)
	}
	f.add(ChoreInput{Title: "Mirror", AreaID: bath, HolderID: &sam, Repeat: daily})
	f.add(ChoreInput{Title: "Floor", AreaID: bath, Repeat: daily, Turns: []string{sam, f.ari.ID}})
	f.add(ChoreInput{Title: "Mail", HolderID: &sam, Repeat: daily})
	there := func(mirror, floor string) {
		f.Helper()
		f.want("Mirror", now+mirror)
		f.want("Floor", now+floor)
		f.want("Mail", now+" Sam")
	}

	f.must(f.home.SetHomes(ctx, f.ari, &Homes{"Hill", "River"}))
	f.must(f.home.SetStay(ctx, f.sam, sam, Stay{From: now, First: "a", Runs: []int{7, 7}}))
	there(" Sam", " Sam")

	// The room is in the home where Sam is not: whoever is there does it.
	undo := f.must(change(&river))
	there(" Sam, today anyone", " Sam, today Ari")
	f.ok(undo(ctx, f.ari))
	there(" Sam", " Sam")
	f.must(change(&river))
	f.must(f.home.SetHomes(ctx, f.ari, &Homes{"Hill", "Lake"}))
	there(" Sam, today anyone", " Sam, today Ari")
	f.must(f.home.ChangeArea(ctx, f.ari, bath, "Bath", "Tiles and tub", nil))
	if got := f.read().Areas[0].Home; got != "b" {
		t.Errorf("after another name and other words: %q", got)
	}

	// Sam goes there, once or for good.
	undo = f.must(f.home.SetStay(ctx, f.sam, sam, Stay{From: now, First: "a", Runs: []int{7, 7}, Changes: []StayChange{{now, now, "b"}}}))
	there(" Sam", " Sam")
	f.ok(undo(ctx, f.sam))
	there(" Sam, today anyone", " Sam, today Ari")
	f.must(f.home.SetStay(ctx, f.sam, sam, Stay{Home: "a"})) // given on purpose
	there(" Sam", " Sam")
	f.must(f.home.SetStay(ctx, f.sam, sam, Stay{From: now, First: "a", Runs: []int{7, 7}}))

	// One home again, and two.
	undo = f.must(f.home.SetHomes(ctx, f.ari, nil))
	there(" Sam", " Sam")
	f.must(f.home.ChangeArea(ctx, f.ari, bath, "Bath", "Tiles", nil))
	f.ok(undo(ctx, f.ari))
	there(" Sam, today anyone", " Sam, today Ari")
	helper := f.ari
	helper.Helper = f.bo
	seen, err := f.home.Read(ctx, helper)
	if f.ok(err); seen.Areas[0].Home != "" {
		t.Error("a helper's link says where the room is")
	}
}
