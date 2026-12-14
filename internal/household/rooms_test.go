package household

import (
	"fmt"
	"slices"
	"strings"
	"testing"
	"time"
)

// rooms says in one line each who looks after a room and what is done there.
func (f *fixture) rooms() string {
	f.Helper()
	h := f.read()
	names := func(ids []string) string {
		all := []string{}
		for _, id := range ids {
			all = append(all, f.who(&id))
		}
		return strings.Join(all, "+")
	}
	lines := []string{}
	for _, a := range h.Areas {
		line := a.Name + " (" + names(a.HolderIDs) + ")"
		for _, c := range h.Chores {
			if c.AreaID == a.ID {
				line += " " + c.Title + ":" + f.who(c.HolderID)
				if c.Turns != nil {
					line += "[" + names(c.Turns) + "]"
				}
			}
		}
		lines = append(lines, line)
	}
	return strings.Join(lines, "; ")
}

func (f *fixture) wantRooms(want string) {
	f.Helper()
	if got := f.rooms(); got != want {
		f.Errorf("got  %s\nwant %s", got, want)
	}
}

func TestRooms(t *testing.T) {
	f := setUp(t)
	ari, sam, bo, now := f.ari.ID, f.sam.ID, f.bo, day(0)
	weekly := &Repeat{Days: 7, From: "elastic"}
	plan := func() []Room {
		return []Room{
			{Name: "Bath", HolderIDs: []string{ari, sam}, Chores: []RoomChore{{"Shower", now, weekly}, {"Mirror", day(3), weekly}}},
			{Name: "Hall", HolderIDs: []string{sam, bo}, Chores: []RoomChore{{"Floor", now, weekly}}},
			{Name: "Attic"},
			{Name: "Study", HolderIDs: []string{bo}, Chores: []RoomChore{{"Dust", now, weekly}}},
			{Name: "Garden", Chores: []RoomChore{{"Leaves", now, &Repeat{Days: 28, From: "fixed"}}}},
		}
	}
	const planned = "Bath (Ari+Sam) Shower:Ari[Ari+Sam] Mirror:Ari[Ari+Sam]; Hall (Sam+Bo) Floor:Sam[Sam+Bo]; Attic (); Study (Bo) Dust:Bo; Garden () Leaves:anyone"

	key := f.key()
	undo := f.must(f.home.AddRooms(ctx, f.ari, key, plan()))
	f.wantRooms(planned)
	f.settle()
	f.wantRooms(planned)
	if c := f.find("Leaves"); *c.Repeat != (Repeat{Days: 28, From: "fixed"}) || c.DoneAt != 0 {
		f.Errorf("%+v", c)
	}
	f.ok(undo(ctx, f.ari))
	f.wantRooms("")
	if h := f.read(); len(h.Chores) != 0 {
		f.Errorf("%+v", h.Chores)
	}

	// Sent again after an answer that was lost.
	key = f.key()
	f.must(f.home.AddRooms(ctx, f.ari, key, plan()))
	f.must(f.home.AddRooms(ctx, f.ari, key, plan()))
	f.wantRooms(planned)

	// What cannot be done whole is not done, also for a room that was there.
	for name, rooms := range map[string][]Room{
		"no name":      {{Name: "Cellar"}, {Name: " "}},
		"nobody":       {{Name: "Cellar", HolderIDs: []string{"who"}}},
		"a chore":      {{Name: "Cellar", Chores: []RoomChore{{"Lamp", now, weekly}, {" ", now, weekly}}}},
		"a later room": {{Name: "attic", HolderIDs: []string{ari}, Chores: []RoomChore{{"Boxes", now, weekly}}}, {Name: "Cellar", Chores: []RoomChore{{"Lamp", "soon", weekly}}}},
		"nothing":      {},
	} {
		if _, err := f.home.AddRooms(ctx, f.ari, f.key(), rooms); err == nil {
			f.Errorf("%s: no error", name)
		}
		f.wantRooms(planned)
	}
	tablet := f.ari
	tablet.Shared = true
	if _, err := f.home.AddRooms(ctx, tablet, f.key(), []Room{{Name: "Cellar"}}); err != errNotYours {
		f.Error(err)
	}

	// A room that was there gets the chores, and Undo leaves it as it was.
	undo = f.must(f.home.AddRooms(ctx, f.ari, f.key(), []Room{{Name: "attic", HolderIDs: []string{ari}, Chores: []RoomChore{{"Boxes", now, weekly}}}}))
	f.wantRooms(strings.Replace(planned, "Attic ()", "Attic (Ari) Boxes:Ari", 1))
	f.ok(undo(ctx, f.ari))
	f.wantRooms(planned)

	id := func(name string) string {
		h := f.read()
		return h.Areas[slices.IndexFunc(h.Areas, func(a Area) bool { return a.Name == name })].ID
	}
	// Chores that went with the room follow, and the one that was given to somebody does not.
	study := id("Study")
	f.add(ChoreInput{Title: "Lamp", HolderID: &sam, AreaID: study, Repeat: weekly})
	wantStudy := func(want string) {
		t.Helper()
		got := ""
		for line := range strings.SplitSeq(f.rooms(), "; ") {
			if strings.HasPrefix(line, "Study") {
				got = line
			}
		}
		if got != want {
			t.Errorf("got %s, want %s", got, want)
		}
	}
	undo = f.must(f.home.Hold(ctx, f.ari, study, ari, true))
	wantStudy("Study (Bo+Ari) Dust:Bo[Bo+Ari] Lamp:Sam")
	f.ok(undo(ctx, f.ari))
	wantStudy("Study (Bo) Dust:Bo Lamp:Sam")
	f.must(f.home.Hold(ctx, f.ari, study, ari, true))
	f.must(f.home.Hold(ctx, f.ari, study, bo, false))
	wantStudy("Study (Ari) Dust:Ari Lamp:Sam")
	f.must(f.home.Hold(ctx, f.ari, study, ari, false))
	wantStudy("Study () Dust:anyone Lamp:Sam")

	// Handed over with its place in the turns.
	hall := id("Hall")
	f.must(f.home.Pass(ctx, f.sam, hall, ari))
	undo = f.must(f.home.Answer(ctx, f.ari, hall, ari, true))
	if got := f.rooms(); !strings.Contains(got, "Hall (Ari+Bo) Floor:Ari[Ari+Bo]") {
		f.Error(got)
	}
	f.ok(undo(ctx, f.ari))
	if got := f.rooms(); !strings.Contains(got, "Hall (Sam+Bo) Floor:Sam[Sam+Bo]") {
		f.Error(got)
	}

	// When it was last done, here and in OpenTodo.
	shower := f.find("Shower")
	undo = f.must(f.home.Tick(ctx, f.ari, shower.ID, now, &ari, time.Time{}))
	if c := f.find("Shower"); c.DoneAt == 0 || c.Day != day(7) || f.who(c.HolderID) != "Sam" {
		f.Errorf("%+v", c)
	}
	f.ok(undo(ctx, f.ari))
	if c := f.find("Shower"); c.DoneAt != 0 {
		f.Errorf("%+v", c)
	}
	f.doneInOpenTodo(f.find("Dust").ID)
	if f.find("Dust").DoneAt == 0 {
		f.Error("done in OpenTodo, and not known here")
	}
	// Before its day.
	mirror := f.find("Mirror")
	f.must(f.home.Tick(ctx, f.ari, mirror.ID, mirror.Day, &ari, time.Time{}))
	if c := f.find("Mirror"); c.Day != day(7) {
		f.Errorf("%+v", c)
	}

	// With its chores, or without them.
	f.must(f.home.RemoveArea(ctx, f.ari, hall, true))
	f.must(f.home.RemoveArea(ctx, f.ari, study, false))
	h := f.read()
	if slices.ContainsFunc(h.Chores, func(c Chore) bool { return c.Title == "Floor" }) || f.find("Lamp").AreaID != "" {
		f.Error(f.rooms())
	}

	many := make([]Room, mostRooms+1)
	for i := range many {
		many[i].Name = fmt.Sprintf("Room %d", i)
	}
	if _, err := f.home.AddRooms(ctx, f.ari, f.key(), many); err != errMissing {
		f.Error(err)
	}
}
