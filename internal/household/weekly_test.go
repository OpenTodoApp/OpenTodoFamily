package household

import (
	"slices"
	"strings"
	"testing"
	"time"
)

func TestWeeks(t *testing.T) {
	if weekOf("1970-01-05") != 0 || weekOf("1970-01-11") != 0 || weekOf("1970-01-12") != 1 || weekOf("1970-01-04") != -1 {
		t.Error(weekOf("1970-01-05"), weekOf("1970-01-11"), weekOf("1970-01-12"), weekOf("1970-01-04"))
	}
	if weekOf("2026-12-14") != weekOf("2026-12-20") || weekOf("2026-12-21") != weekOf("2026-12-14")+1 {
		t.Error("a week is from Monday to Sunday")
	}
	people := anchored([]string{"ari", "sam", "noor"}, "sam", "2026-12-14")
	if thisWeek(people, "2026-12-14") != "sam" || thisWeek(people, "2026-12-21") != "noor" || thisWeek(people, "2026-12-07") != "ari" {
		t.Error(people)
	}
	if got := fromThisWeek(people, "2026-12-14"); !slices.Equal(got, []string{"sam", "noor", "ari"}) {
		t.Error(got)
	}
	// The same as the app, for the same days: see weekly.test.ts.
	if weekOf("2026-12-14") != 2971 {
		t.Error(weekOf("2026-12-14"))
	}
}

func TestWeekly(t *testing.T) {
	f := setUp(t)
	ari, sam, bo := f.ari.ID, f.sam.ID, f.bo
	daily := &Repeat{Days: 1, From: "fixed"}
	f.must(f.home.AddRooms(ctx, f.ari, f.key(), []Room{{Name: "Kitchen", HolderIDs: []string{ari}, Chores: []RoomChore{{"Dishes", day(0), daily}}}}))
	kitchen := f.read().Areas[0].ID
	order := func() string {
		a := f.read().Areas[0]
		names := []string{}
		for _, id := range fromThisWeek(a.Weekly, f.home.today()) {
			names = append(names, f.who(&id))
		}
		return strings.Join(names, ",")
	}
	start := time.Now()
	weeksOn := func(n int) {
		f.home.Now = func() time.Time { return start.AddDate(0, 0, 7*n) }
		f.settle()
	}

	// In turns, whose week it is first, with the chores that go with the room.
	undo := f.must(f.home.SetWeekly(ctx, f.ari, kitchen, []string{sam, ari, bo}))
	f.wantRooms("Kitchen (Sam) Dishes:Sam")
	if got := order(); got != "Sam,Ari,Bo" {
		f.Error(got)
	}
	f.ok(undo(ctx, f.ari))
	f.wantRooms("Kitchen (Ari) Dishes:Ari")
	if a := f.read().Areas[0]; a.Weekly != nil {
		f.Error(a.Weekly)
	}
	f.must(f.home.SetWeekly(ctx, f.ari, kitchen, []string{sam, ari, bo}))
	tablet := f.ari
	tablet.Shared = true
	if _, err := f.home.SetWeekly(ctx, tablet, kitchen, nil); err != errNotYours {
		f.Error(err)
	}

	// Nothing changes before Monday, and on Monday the next one has it, without anyone opening the app.
	f.settle()
	f.wantRooms("Kitchen (Sam) Dishes:Sam")
	weeksOn(1)
	f.wantRooms("Kitchen (Ari) Dishes:Ari")
	if got := order(); got != "Ari,Bo,Sam" {
		f.Error(got)
	}

	// Taken by hand, the turns go on from who took it.
	f.must(f.home.Pass(ctx, f.ari, kitchen, sam))
	f.settle()
	f.wantRooms("Kitchen (Ari) Dishes:Ari") // waits for the answer
	f.must(f.home.Answer(ctx, f.sam, kitchen, sam, true))
	f.wantRooms("Kitchen (Sam) Dishes:Sam")
	weeksOn(2)
	f.wantRooms("Kitchen (Ari) Dishes:Ari")

	// Someone joins at the end; leaving on one's week gives it to the next.
	f.must(f.home.Hold(ctx, f.ari, kitchen, bo, false))
	if got := order(); got != "Ari,Sam" {
		f.Error(got)
	}
	f.must(f.home.Hold(ctx, f.ari, kitchen, bo, true))
	if got := order(); got != "Ari,Sam,Bo" {
		f.Error(got)
	}
	f.must(f.home.Hold(ctx, f.ari, kitchen, ari, false))
	f.wantRooms("Kitchen (Sam) Dishes:Sam")

	// Out of turns, whoever has it keeps it, also the next Monday.
	f.must(f.home.SetWeekly(ctx, f.ari, kitchen, nil))
	weeksOn(3)
	f.wantRooms("Kitchen (Sam) Dishes:Sam")
	if a := f.read().Areas[0]; a.Weekly != nil {
		f.Error(a.Weekly)
	}
}

func TestOffer(t *testing.T) {
	f := setUp(t)
	ari, sam := f.ari.ID, f.sam.ID
	daily := &Repeat{Days: 1, From: "fixed"}
	f.must(f.home.AddRooms(ctx, f.ari, f.key(), []Room{{Name: "Kitchen", HolderIDs: []string{ari}, Chores: []RoomChore{{"Dishes", day(0), daily}}}}))
	kitchen := f.read().Areas[0].ID
	var told []News
	f.home.Tell = func(n News) { told = append(told, n) }

	// Offered, kept in OpenTodo, and taken back by whoever offered.
	f.must(f.home.OfferToTake(ctx, f.sam, kitchen))
	if p := f.read().Areas[0].Passing; p == nil || *p != (Passing{From: ari, To: sam, Offered: true}) {
		f.Errorf("%+v", p)
	}
	if len(told) != 1 || told[0].For() != ari {
		f.Errorf("%+v", told)
	}
	if _, err := f.home.OfferToTake(ctx, f.sam, kitchen); err != errTaken {
		f.Error("offered twice", err)
	}
	if _, err := f.home.TakeBack(ctx, f.ari, kitchen); err != errNotYours {
		f.Error(err)
	}
	f.must(f.home.TakeBack(ctx, f.sam, kitchen))
	if f.read().Areas[0].Passing != nil {
		f.Error("still offered")
	}

	// Only whoever holds it answers; accepted, the room and its chores move.
	f.must(f.home.OfferToTake(ctx, f.sam, kitchen))
	if _, err := f.home.Answer(ctx, f.sam, kitchen, sam, true); err != errTaken {
		f.Error(err)
	}
	undo := f.must(f.home.Answer(ctx, f.ari, kitchen, ari, true))
	f.wantRooms("Kitchen (Sam) Dishes:Sam")
	if last := told[len(told)-1]; last.Kind != Answered || last.For() != sam {
		f.Errorf("%+v", last)
	}
	f.ok(undo(ctx, f.ari))
	f.wantRooms("Kitchen (Ari) Dishes:Ari")
	if _, err := f.home.OfferToTake(ctx, f.ari, kitchen); err != errTaken {
		f.Error("offered to oneself", err)
	}
}
