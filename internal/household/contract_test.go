package household

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/http/httputil"
	"net/url"
	"os"
	"slices"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

var ctx = context.Background()

type fixture struct {
	*testing.T
	ot       *opentodotest.Server
	home     *Home
	ari, sam Actor
	bo       string // has no account
	dir      string
}

func setUp(t *testing.T) *fixture {
	t.Helper()
	f := &fixture{T: t, ot: opentodotest.Start(t), dir: t.TempDir()}
	f.open()
	f.ok(f.home.Store.SetWorkspace(ctx, f.ot.WorkspaceID))
	f.ok(f.home.Prepare(ctx, f.ot.Ari.Session, f.ot.WorkspaceID, "en", nil))
	for _, p := range []struct {
		person opentodotest.Person
		actor  *Actor
	}{{f.ot.Ari, &f.ari}, {f.ot.Sam, &f.sam}} {
		caller, token := f.ot.Token(t, p.person)
		*p.actor = Actor{ID: p.person.ID, Caller: caller}
		_, _, err := f.home.Store.Create(ctx, store.Person{ID: p.person.ID, Name: p.person.Name, Token: token.Secret, TokenID: token.ID}, "Phone", time.Now())
		f.ok(err)
	}
	f.must(f.home.AddPerson(ctx, f.ari, f.key(), PersonInput{Name: "Bo", Icon: "turtle", Hue: "teal"}))
	f.bo = f.read().named("Bo").ID
	return f
}

// open starts the app's side, as after a restart.
func (f *fixture) open() {
	f.Helper()
	if f.home != nil {
		f.ok(f.home.Store.Close())
	}
	s, _, err := store.Open(ctx, f.dir, "")
	f.ok(err)
	f.Cleanup(func() { _ = s.Close() })
	f.home = &Home{Store: s, Now: time.Now}
}

func (f *fixture) ok(err error) {
	f.Helper()
	if err != nil {
		f.Fatal(err)
	}
}

func (f *fixture) must(undo Undo, err error) Undo {
	f.Helper()
	f.ok(err)
	return undo
}

var keys atomic.Int64

func (f *fixture) key() string { return fmt.Sprintf("test-%d", keys.Add(1)) }

func (f *fixture) read() *Household {
	f.Helper()
	h, err := f.home.Read(ctx, f.sam)
	f.ok(err)
	return h
}

func day(offset int) string { return time.Now().AddDate(0, 0, offset).Format(time.DateOnly) }

func (f *fixture) add(in ChoreInput) string {
	f.Helper()
	if in.Day == "" {
		in.Day = day(0)
	}
	f.must(f.home.AddChore(ctx, f.ari, f.key(), in))
	return f.find(in.Title).ID
}

func (f *fixture) find(title string) *Chore {
	f.Helper()
	h := f.read()
	i := slices.IndexFunc(h.Chores, func(c Chore) bool { return c.Title == title })
	if i < 0 {
		f.Fatalf("no chore %q in %+v", title, h.Chores)
	}
	return &h.Chores[i]
}

func (f *fixture) who(p *string) string {
	if p == nil {
		return "anyone"
	}
	if person := f.read().person(*p); person != nil {
		return person.Name
	}
	return "unknown"
}

// state says in one line what matters about a chore.
func (f *fixture) state(title string) string {
	f.Helper()
	c := f.find(title)
	s := c.Day + " " + f.who(c.HolderID)
	if c.StandIn != nil {
		s += ", today " + f.who(c.StandIn.PersonID)
	}
	return s
}

func (f *fixture) want(title, state string) {
	f.Helper()
	if got := f.state(title); got != state {
		f.Errorf("%s: %s, want %s", title, got, state)
	}
}

func (f *fixture) done(title string) []string {
	var list []string
	for _, c := range f.read().Completions {
		if c.Title == title {
			list = append(list, c.Day+" "+f.who(c.PersonID))
		}
	}
	return list
}

func (f *fixture) wantDone(title string, days ...string) {
	f.Helper()
	if got := f.done(title); !slices.Equal(got, days) {
		f.Errorf("%s done: %v, want %v", title, got, days)
	}
}

var daily = &Repeat{Days: 1, From: "fixed"}

func TestHousehold(t *testing.T) {
	f := setUp(t)
	in := func(t *testing.T) *fixture { g := *f; g.T = t; return &g }
	ari, sam := f.ari.ID, f.sam.ID
	now := day(0)

	t.Run("people", func(t *testing.T) {
		f := in(t)
		h := f.read()
		if len(h.People) != 3 || h.named("bo").Icon != "turtle" || h.named("Sam").Icon == "" || h.named("Sam").Hue == h.named("Ari").Hue || len(h.Missing) != 0 {
			f.Errorf("%+v %v", h.People, h.Missing)
		}
		if _, err := f.home.AddPerson(ctx, f.ari, f.key(), PersonInput{Name: " sam "}); err != errNameTaken {
			f.Error(err)
		}
		if _, err := f.home.AddPerson(ctx, f.ari, f.key(), PersonInput{Name: "A, B"}); err != errName {
			f.Error(err)
		}
		f.must(f.home.ChangePerson(ctx, f.sam, sam, PersonInput{Name: "ignored", Icon: "leaf", Hue: "green"}))
		if p := f.read().named("Sam"); p == nil || p.Icon != "leaf" || p.Hue != "green" || len(f.read().People) != 3 {
			f.Errorf("%+v", f.read().People)
		}
		if _, err := f.home.ChangePerson(ctx, f.sam, ari, PersonInput{Icon: "cat"}); err != errNotYours {
			f.Error(err)
		}
	})

	t.Run("taking one day of a repeating chore, finished in the app", func(t *testing.T) {
		f := in(t)
		id := f.add(ChoreInput{Title: "Dishes", Repeat: daily, DoneMeans: "Sink empty"})
		undo := f.must(f.home.Take(ctx, f.sam, id, sam))
		f.want("Dishes", now+" anyone, today Sam")
		if task, _ := f.ari.Caller.Task(ctx, id); task.AssigneeID != sam {
			f.Error("it is not in Sam's OpenTodo")
		}
		if _, err := f.home.Take(ctx, f.ari, id, ari); err != errTaken {
			f.Error(err)
		}
		f.ok(undo(ctx, f.sam))
		f.want("Dishes", now+" anyone")
		f.must(f.home.Take(ctx, f.sam, id, sam))
		untick := f.must(f.home.Tick(ctx, f.sam, id, now, &sam, time.Time{}))
		f.want("Dishes", day(1)+" anyone")
		f.wantDone("Dishes", now+" Sam")
		f.ok(untick(ctx, f.sam))
		f.want("Dishes", now+" anyone, today Sam")
		f.wantDone("Dishes")
	})

	t.Run("giving back one day, finished by someone else", func(t *testing.T) {
		f := in(t)
		id := f.add(ChoreInput{Title: "Plants", Repeat: daily, HolderID: &sam})
		if _, err := f.home.GiveBack(ctx, f.ari, id, sam); err != errNotYours {
			f.Error(err)
		}
		f.must(f.home.GiveBack(ctx, f.sam, id, sam))
		f.want("Plants", now+" Sam, today anyone")
		f.must(f.home.Tick(ctx, f.ari, id, now, &ari, time.Time{}))
		f.want("Plants", day(1)+" Sam")
		f.wantDone("Plants", now+" Ari")
	})

	t.Run("finished in OpenTodo, with a restart in between", func(t *testing.T) {
		f := in(t)
		id := f.add(ChoreInput{Title: "Bins", Repeat: daily})
		f.must(f.home.Take(ctx, f.sam, id, sam))
		other := openAgain(f)
		f.ok(other.Settle(ctx, f.ot.Client))
		f.want("Bins", now+" anyone, today Sam")
		_, err := f.sam.Caller.PatchTask(ctx, id, map[string]any{"completed_at": time.Now().UnixMilli()})
		f.ok(err)
		f.want("Bins", day(1)+" anyone") // shown right before it is put right
		f.ok(other.Settle(ctx, f.ot.Client))
		if task, _ := f.ari.Caller.Task(ctx, id); task.AssigneeID != "" {
			f.Error("the next day is still Sam's in OpenTodo")
		}
		f.want("Bins", day(1)+" anyone")
		f.wantDone("Bins", now+" Sam")
	})

	t.Run("the home is disconnected", func(t *testing.T) {
		f := in(t)
		id := f.add(ChoreInput{Title: "Windows", Repeat: daily})
		f.must(f.home.Take(ctx, f.sam, id, sam))
		f.ok(f.home.RestoreAll(ctx, f.ari))
		f.want("Windows", now+" anyone")
		if task, _ := f.ari.Caller.Task(ctx, id); task.AssigneeID != "" {
			f.Error("it would be Sam's for ever")
		}
	})

	t.Run("ticked on the tablet as someone without an account", func(t *testing.T) {
		f := in(t)
		id := f.add(ChoreInput{Title: "Table", Repeat: daily, HolderID: &f.bo})
		tablet := f.ari
		tablet.Shared = true
		f.want("Table", now+" Bo")
		undo := f.must(f.home.Tick(ctx, tablet, id, now, &sam, time.Time{}))
		f.want("Table", day(1)+" Bo")
		f.wantDone("Table", now+" Sam")
		f.ok(undo(ctx, tablet))
		f.want("Table", now+" Bo")
		f.must(f.home.Tick(ctx, tablet, id, now, &f.bo, time.Time{}))
		f.wantDone("Table", now+" Bo")
		f.must(f.home.Tick(ctx, tablet, id, day(1), nil, time.Time{}))
		f.wantDone("Table", now+" Bo", day(1)+" anyone")
		f.want("Table", day(2)+" Bo")
		once := f.add(ChoreInput{Title: "Parcel", HolderID: &sam})
		undo = f.must(f.home.Tick(ctx, tablet, once, now, &f.bo, time.Time{}))
		f.wantDone("Parcel", now+" Bo")
		f.ok(undo(ctx, tablet))
		f.want("Parcel", now+" Sam")
	})

	t.Run("twenty ticks at once are one day", func(t *testing.T) {
		f := in(t)
		for _, c := range []ChoreInput{{Title: "Cat", Repeat: daily}, {Title: "Filter", Repeat: &Repeat{Days: 14, From: "elastic"}}} {
			id := f.add(c)
			var wg sync.WaitGroup
			errs := make([]error, 20)
			for i := range 20 {
				by := []Actor{f.ari, f.sam}[i%2]
				wg.Go(func() { _, errs[i] = f.home.Tick(ctx, by, id, now, &by.ID, time.Time{}) })
			}
			wg.Wait()
			f.ok(errors.Join(errs...))
			f.want(c.Title, day(c.Repeat.Days)+" anyone")
			if n := len(f.done(c.Title)); n != 1 {
				f.Errorf("%s done %d times", c.Title, n)
			}
		}
	})

	t.Run("a lost reply", func(t *testing.T) {
		f := in(t)
		id := f.add(ChoreInput{Title: "Hob", Repeat: daily})
		lossy := f.sam
		lossy.Caller = losesReplies(f, f.sam)
		f.must(f.home.Tick(ctx, lossy, id, now, &sam, time.Time{}))
		f.must(f.home.Tick(ctx, lossy, id, now, &sam, time.Time{})) // the phone asks again
		f.want("Hob", day(1)+" anyone")
		f.wantDone("Hob", now+" Sam")
	})

	t.Run("ticked without a network, and sent later", func(t *testing.T) {
		f := in(t)
		at := func(ago time.Duration) time.Time { return time.Now().Add(-ago) }
		on := func(when time.Time, days int) string { return when.AddDate(0, 0, days).Format(time.DateOnly) }
		for _, c := range []struct {
			name string
			made time.Time
			want string // the day it counts from
		}{
			{"Yesterday", at(24 * time.Hour), on(at(24*time.Hour), 5)},
			{"Clock ahead", at(-48 * time.Hour), on(at(0), 5)},
			{"Too long ago", at(240 * time.Hour), on(at(168*time.Hour), 5)},
		} {
			id := f.add(ChoreInput{Title: c.name, Repeat: &Repeat{Days: 5, From: "elastic"}})
			f.must(f.home.Tick(ctx, f.sam, id, now, &sam, c.made))
			if got := f.find(c.name).Day; got != c.want {
				f.Errorf("%s comes back on %s, not %s", c.name, got, c.want)
			}
			h := f.read()
			i := slices.IndexFunc(h.Completions, func(d Completion) bool { return d.Title == c.name })
			if c.name == "Yesterday" && (i < 0 || h.Completions[i].At != c.made.UnixMilli()) {
				f.Error("it was done at another time", h.Completions)
			}
		}

		// Yesterday's, sent this morning: today is still to do.
		for _, c := range []ChoreInput{{Title: "Beds", Day: day(-1), Repeat: daily}, {Title: "Paper", Day: day(-1), Repeat: &Repeat{Days: 7, From: "fixed"}}} {
			id := f.add(c)
			f.must(f.home.Tick(ctx, f.sam, id, day(-1), &sam, at(24*time.Hour)))
			f.want(c.Title, day(c.Repeat.Days-1)+" anyone")
			f.wantDone(c.Title, day(-1)+" Sam")
		}

		// Done a day late: by the calendar today's is still to do, and counted from the last time it is not.
		for from, want := range map[string]string{"fixed": now, "elastic": day(1)} {
			id := f.add(ChoreInput{Title: "Dishes " + from, Day: day(-1), Repeat: &Repeat{Days: 1, From: from}, HolderID: &sam, Turns: []string{sam, ari}})
			f.must(f.home.Tick(ctx, f.sam, id, day(-1), &sam, time.Time{}))
			f.want("Dishes "+from, want+" Ari")
		}

		// Undo finds it where it was put.
		id := f.add(ChoreInput{Title: "Descale", Repeat: &Repeat{Days: 5, From: "elastic"}})
		f.ok(f.must(f.home.Tick(ctx, f.sam, id, now, &sam, at(24*time.Hour)))(ctx, f.sam))
		f.want("Descale", now+" anyone")

		id = f.add(ChoreInput{Title: "Litter", Repeat: daily})
		f.must(f.home.Tick(ctx, f.sam, id, now, &sam, at(time.Hour)))
		f.want("Litter", day(1)+" anyone")
		// Ari ticked the same day without a network, and the server no longer knows either of them.
		undo := f.must(f.home.Tick(ctx, f.ari, id, now, &ari, at(2*time.Hour)))
		f.want("Litter", day(1)+" anyone")
		f.wantDone("Litter", now+" Sam")
		if err := undo(ctx, f.ari); err != errTooLate {
			f.Error("it says that it was put back:", err)
		}
		f.wantDone("Litter", now+" Sam")
	})

	t.Run("changing and removing a chore", func(t *testing.T) {
		f := in(t)
		id := f.add(ChoreInput{Title: "Fridge", Repeat: &Repeat{Days: 14, From: "elastic"}, HolderID: &sam})
		c := f.find("Fridge")
		if c.Repeat.Days != 14 || c.Repeat.From != "elastic" {
			f.Errorf("%+v", c.Repeat)
		}
		undo := f.must(f.home.ChangeChore(ctx, f.ari, id, ChoreInput{Title: "Clean the fridge", Day: day(3), HolderID: &f.bo, DoneMeans: "No old food"}))
		f.want("Clean the fridge", day(3)+" Bo")
		if f.find("Clean the fridge").Repeat != nil {
			f.Error("it still repeats")
		}
		f.ok(undo(ctx, f.ari))
		f.want("Fridge", now+" Sam")
		undo = f.must(f.home.RemoveChore(ctx, f.ari, id))
		if h := f.read(); slices.ContainsFunc(h.Chores, func(c Chore) bool { return c.ID == id }) {
			f.Error("still there")
		}
		f.ok(undo(ctx, f.ari))
		f.want("Fridge", now+" Sam")
	})

	t.Run("areas and handing over", func(t *testing.T) {
		f := in(t)
		f.must(f.home.AddRooms(ctx, f.ari, f.key(), []Room{{Name: "Kitchen"}}))
		area := func() *Area {
			for _, a := range f.read().Areas {
				if a.Name == "Kitchen" {
					return &a
				}
			}
			f.Fatal("no kitchen")
			return nil
		}
		id := area().ID
		f.must(f.home.ChangeArea(ctx, f.ari, id, "Kitchen", "Dishes, hob", nil))
		if _, err := f.home.AddRooms(ctx, f.ari, f.key(), []Room{{Name: "Hall"}, {Name: "hall"}}); err != errNameTaken {
			f.Error(err)
		}
		f.must(f.home.Hold(ctx, f.ari, id, ari, true))
		f.must(f.home.Hold(ctx, f.ari, id, f.bo, true))
		f.add(ChoreInput{Title: "Oven", HolderID: &ari, AreaID: id, Repeat: daily})
		kettle := f.add(ChoreInput{Title: "Kettle", HolderID: &ari, AreaID: id, Repeat: daily})
		f.add(ChoreInput{Title: "Bread", HolderID: &f.bo, AreaID: id})
		f.must(f.home.GiveBack(ctx, f.ari, kettle, ari))
		if _, err := f.home.Pass(ctx, f.sam, id, sam); err != errNotYours {
			f.Error(err)
		}
		f.must(f.home.Pass(ctx, f.ari, id, sam))
		if p := area().Passing; p == nil || p.From != ari || p.To != sam {
			f.Errorf("%+v", p)
		}
		if _, err := f.home.Answer(ctx, f.ari, id, sam, true); err != errNotYours {
			f.Error(err)
		}
		f.want("Oven", now+" Ari")
		undo := f.must(f.home.Answer(ctx, f.sam, id, sam, true))
		f.want("Oven", now+" Sam")
		f.want("Kettle", now+" Sam, today anyone")
		f.want("Bread", now+" Bo")
		if a := area(); a.Passing != nil || !slices.Equal(a.HolderIDs, []string{sam, f.bo}) || a.Includes != "Dishes, hob" {
			f.Errorf("%+v", a)
		}
		f.ok(undo(ctx, f.sam))
		f.want("Oven", now+" Ari")
		if a := area(); a.Passing == nil || !slices.Equal(a.HolderIDs, []string{ari, f.bo}) {
			f.Errorf("%+v", a)
		}
		f.must(f.home.TakeBack(ctx, f.ari, id))
		f.must(f.home.ChangeArea(ctx, f.ari, id, "Cooking", "Meals", nil))
		i := slices.IndexFunc(f.read().Areas, func(a Area) bool { return a.Name == "Cooking" })
		if i < 0 || len(f.read().Areas[i].HolderIDs) != 2 {
			f.Error("renaming lost the holders")
		}
		f.must(f.home.ChangePerson(ctx, f.ari, f.bo, PersonInput{Name: "Bobbie", Icon: "turtle", Hue: "teal"}))
		f.want("Bread", now+" Bobbie")
		if a := f.read().Areas[i]; len(a.HolderIDs) != 2 {
			f.Errorf("%+v", a)
		}
		f.must(f.home.ChangePerson(ctx, f.ari, f.bo, PersonInput{Name: "Bo", Icon: "turtle", Hue: "teal"}))
		f.must(f.home.RemoveArea(ctx, f.ari, id, false))
		if f.find("Oven").AreaID != "" {
			f.Error("the chore went with the area")
		}
	})

	t.Run("shopping", func(t *testing.T) {
		f := in(t)
		aisle := func(key string) string {
			for _, a := range f.read().Aisles {
				if a.Key == key {
					return a.ID
				}
			}
			f.Fatal("no aisle " + key)
			return ""
		}
		list := func() string {
			s := []string{}
			for _, i := range f.read().Shopping {
				one := strings.TrimSpace(i.Quantity + " " + i.Name)
				if i.TickedAt != 0 {
					one = "(" + one + ")"
				}
				s = append(s, one)
			}
			slices.Sort(s)
			return strings.Join(s, ", ")
		}
		want := func(w string) {
			f.Helper()
			if got := list(); got != w {
				f.Errorf("got %s, want %s", got, w)
			}
		}
		key := f.key()
		entries := []Entry{{Name: "milk", SectionID: aisle("dairy")}, {Name: "eggs", Quantity: "6", SectionID: aisle("dairy")}, {Name: "tahini"}}
		undo := f.must(f.home.AddShopping(ctx, f.sam, key, entries))
		f.must(f.home.AddShopping(ctx, f.sam, key, entries)) // sent again
		want("6 eggs, milk, tahini")
		f.ok(undo(ctx, f.sam))
		want("")
		f.must(f.home.AddShopping(ctx, f.sam, f.key(), entries))
		f.must(f.home.AddShopping(ctx, f.ari, f.key(), []Entry{{Name: "Milk"}}))
		want("6 eggs, milk, tahini")
		id := func(name string) string {
			for _, i := range f.read().Shopping {
				if i.Name == name {
					return i.ID
				}
			}
			f.Fatal("no " + name)
			return ""
		}
		f.must(f.home.TickItem(ctx, f.sam, id("eggs"), true))
		f.must(f.home.TickItem(ctx, f.ari, id("eggs"), true))
		want("(6 eggs), milk, tahini")
		undo = f.must(f.home.AddShopping(ctx, f.sam, f.key(), []Entry{{Name: "Eggs"}}))
		want("eggs, milk, tahini")
		f.ok(undo(ctx, f.sam))
		want("(6 eggs), milk, tahini")
		f.must(f.home.MoveItem(ctx, f.sam, id("tahini"), aisle("pantry")))
		f.must(f.home.TickItem(ctx, f.sam, id("tahini"), true))
		f.must(f.home.AddShopping(ctx, f.sam, f.key(), []Entry{{Name: "tahini", SectionID: aisle("produce")}}))
		for _, i := range f.read().Shopping {
			if i.Name == "tahini" && i.SectionID != aisle("pantry") {
				f.Error("it forgot the aisle")
			}
		}
	})

	t.Run("roles", func(t *testing.T) {
		f := in(t)
		tablet := Actor{ID: ari, Caller: f.ari.Caller, Shared: true}
		role := func(name string) *Role {
			h := f.read()
			if id := roleNamed(h.Roles, name); id != "" && id != noRole {
				return h.role(id)
			}
			f.Fatalf("no role %q in %+v", name, h.Roles)
			return nil
		}
		has := func(person string) string {
			h := f.read()
			if r := h.role(h.person(person).RoleID); r != nil {
				return r.Name
			}
			return h.person(person).RoleID
		}
		chore, area := f.add(ChoreInput{Title: "Sweep"}), ""
		f.must(f.home.AddRooms(ctx, f.ari, f.key(), []Room{{Name: "Porch"}}))
		for _, a := range f.read().Areas {
			if a.Name == "Porch" {
				area = a.ID
			}
		}
		f.must(f.home.AddChore(ctx, tablet, f.key(), ChoreInput{Title: "From the tablet", Day: now}))

		key, little := f.key(), Role{Name: "Little ones"}
		undo := f.must(f.home.AddRole(ctx, f.ari, key, little, f.bo))
		if has(f.bo) != "Little ones" || len(f.read().People) != 3 {
			f.Errorf("%+v", f.read().People)
		}
		if _, err := f.home.AddChore(ctx, tablet, f.key(), ChoreInput{Title: "X", Day: now}); err != errNotYours {
			f.Error("the tablet does more than everyone may:", err)
		}
		f.must(f.home.Tick(ctx, tablet, f.add(ChoreInput{Title: "Anyway"}), now, &f.bo, time.Time{}))
		f.ok(undo(ctx, f.ari))
		if has(f.bo) != "" || len(f.read().Roles) != 0 {
			f.Errorf("%+v", f.read().Roles)
		}

		f.must(f.home.AddRole(ctx, f.ari, f.key(), little, sam))
		id := role("little ONES").ID
		nobody := func(err error) {
			f.Helper()
			if err != errNotYours {
				f.Errorf("got %v", err)
			}
		}
		try := func(_ Undo, err error) error { return err }
		nobody(try(f.home.AddChore(ctx, f.sam, f.key(), ChoreInput{Title: "X", Day: now})))
		nobody(try(f.home.ChangeChore(ctx, f.sam, chore, ChoreInput{Title: "X", Day: now})))
		nobody(try(f.home.RemoveChore(ctx, f.sam, chore)))
		nobody(try(f.home.AddRooms(ctx, f.sam, f.key(), []Room{{Name: "X"}})))
		nobody(try(f.home.ChangeArea(ctx, f.sam, area, "X", "", nil)))
		nobody(try(f.home.RemoveArea(ctx, f.sam, area, false)))
		nobody(try(f.home.Hold(ctx, f.sam, area, ari, true)))
		nobody(try(f.home.AddPerson(ctx, f.sam, f.key(), PersonInput{Name: "X"})))
		nobody(try(f.home.ChangePerson(ctx, f.sam, f.bo, PersonInput{Name: "X"})))
		nobody(try(f.home.RemovePerson(ctx, f.sam, f.bo)))
		nobody(try(f.home.AddRole(ctx, f.sam, f.key(), Role{Name: "X", People: true}, sam)))
		nobody(try(f.home.ChangeRole(ctx, f.sam, id, Role{Name: "X", People: true})))
		nobody(try(f.home.RemoveRole(ctx, f.sam, id)))
		nobody(try(f.home.GiveRole(ctx, f.sam, sam, "")))
		f.must(f.home.Take(ctx, f.sam, chore, sam))
		f.must(f.home.Hold(ctx, f.sam, area, sam, true))
		f.must(f.home.ChangePerson(ctx, f.sam, sam, PersonInput{Icon: "moon", Hue: "blue"}))
		if has(sam) != "Little ones" || f.read().person(sam).Icon != "moon" {
			f.Errorf("a new drawing lost the role: %+v", f.read().person(sam))
		}

		undo = f.must(f.home.ChangeRole(ctx, f.ari, id, Role{Name: "Helpers", Chores: true}))
		if r := role("Helpers"); has(sam) != "Helpers" || !r.Chores || r.People || f.read().person(sam).Icon != "moon" {
			f.Errorf("%+v %s", r, has(sam))
		}
		f.must(f.home.ChangeChore(ctx, f.sam, chore, ChoreInput{Title: "Sweep the porch", Day: now}))
		f.ok(undo(ctx, f.ari))
		if r := role("Little ones"); r.Chores || has(sam) != "Little ones" {
			f.Errorf("%+v", r)
		}
		if _, err := f.home.AddRole(ctx, f.ari, f.key(), Role{Name: "little ones"}, ""); err != errNameTaken {
			f.Error(err)
		}
		if _, err := f.home.RemoveRole(ctx, f.ari, id); err != errInUse {
			f.Error(err)
		}

		// The owner is never locked out.
		f.must(f.home.GiveRole(ctx, f.ari, ari, id))
		undo = f.must(f.home.GiveRole(ctx, f.ari, ari, ""))
		f.ok(undo(ctx, f.ari))
		if has(ari) != "Little ones" {
			f.Error(has(ari))
		}
		f.must(f.home.GiveRole(ctx, f.ari, ari, ""))

		// A home from before there were roles gets them when its owner signs in.
		var lists, older Lists
		f.ok(f.home.Store.Lists(ctx, &lists))
		older = lists
		older.Roles, older.Role, older.May = "", "", ""
		f.ok(f.home.Store.SetLists(ctx, older))
		if h := f.read(); !slices.Equal(h.Missing, []string{"roles"}) || len(h.People) < 3 {
			f.Errorf("%+v", h)
		}
		if _, err := f.home.AddRole(ctx, f.ari, f.key(), Role{Name: "X"}, ""); err != errNotReady {
			f.Error(err)
		}
		f.ok(f.home.Renew(ctx, f.ot.Ari.Session, f.ot.WorkspaceID))
		older = Lists{}
		f.ok(f.home.Store.Lists(ctx, &older))
		if older != lists || has(sam) != "Little ones" {
			f.Errorf("%+v, want %+v", older, lists)
		}

		// A role deleted in OpenTodo opens nothing.
		f.ok(f.ari.Caller.DeleteTask(ctx, id))
		if has(sam) != noRole {
			f.Error(has(sam))
		}
		nobody(try(f.home.AddChore(ctx, f.sam, f.key(), ChoreInput{Title: "X", Day: now})))
		f.must(f.home.GiveRole(ctx, f.ari, sam, ""))
		f.must(f.home.RemoveChore(ctx, f.sam, chore))
	})

	t.Run("things outside the household cannot be reached", func(t *testing.T) {
		f := in(t)
		other, err := f.ari.Caller.CreateProject(ctx, opentodo.Project{Name: "Private", WorkspaceID: f.ot.WorkspaceID})
		f.ok(err)
		task, err := f.ari.Caller.CreateTask(ctx, map[string]any{"title": "Secret", "project_id": other.ID})
		f.ok(err)
		_, err = f.home.RemoveChore(ctx, f.ari, task.ID)
		_, missing := f.home.RemoveChore(ctx, f.ari, "00000000-0000-4000-8000-000000000000")
		if err != errMissing || missing != errMissing {
			f.Error(err, missing)
		}
		if _, err := f.home.TickItem(ctx, f.sam, task.ID, true); err != errMissing {
			f.Error(err)
		}
	})
}

func openAgain(f *fixture) *Home {
	f.Helper()
	s, _, err := store.Open(ctx, f.dir, "")
	f.ok(err)
	f.Cleanup(func() { _ = s.Close() })
	return &Home{Store: s, Now: time.Now}
}

// losesReplies passes everything on to OpenTodo and drops the answer to every change.
func losesReplies(f *fixture, as Actor) *opentodo.Caller {
	_, token := f.ot.Token(f.T, map[string]opentodotest.Person{f.ari.ID: f.ot.Ari, f.sam.ID: f.ot.Sam}[as.ID])
	proxy := httputil.NewSingleHostReverseProxy(f.ot.URL)
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPatch {
			proxy.ServeHTTP(w, r)
			return
		}
		proxy.ServeHTTP(httptest.NewRecorder(), r)
		panic(http.ErrAbortHandler)
	}))
	f.Cleanup(s.Close)
	u, _ := url.Parse(s.URL)
	return opentodo.New(u).WithToken(token.Secret)
}

func TestSetupCanStopAnywhere(t *testing.T) {
	ot := opentodotest.Start(t)
	s, _, err := store.Open(ctx, t.TempDir(), "")
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = s.Close() }()
	home := &Home{Store: s, Now: time.Now}
	if err := s.SetWorkspace(ctx, ot.WorkspaceID); err != nil {
		t.Fatal(err)
	}
	proxy := httputil.NewSingleHostReverseProxy(ot.URL)
	allowed := 0
	var changes int
	front := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && !strings.Contains(r.URL.Path, "/auth/") {
			if changes++; changes > allowed {
				proxy.ServeHTTP(httptest.NewRecorder(), r) // it happens, and the app never hears
				panic(http.ErrAbortHandler)
			}
		}
		proxy.ServeHTTP(w, r)
	}))
	defer front.Close()
	u, _ := url.Parse(front.URL)
	in, err := opentodo.New(u).SignIn(ctx, ot.Ari.Email, opentodotest.Password)
	if err != nil {
		t.Fatal(err)
	}
	stops := 0
	for ; stops < 60; stops++ {
		changes, allowed = 0, stops
		if err := home.Prepare(ctx, in.Session, ot.WorkspaceID, "it", nil); err == nil {
			break
		}
	}
	t.Logf("finished after %d stops", stops)
	projects, err := ot.Ari.Session.Projects(ctx)
	if err != nil {
		t.Fatal(err)
	}
	names := []string{}
	var chores string
	for _, p := range projects {
		if p.WorkspaceID == ot.WorkspaceID {
			names = append(names, p.Name)
			if p.Name == "Faccende" {
				chores = p.ID
			}
		}
	}
	slices.Sort(names)
	if !slices.Equal(names, []string{"Faccende", "Pasti", "Persone", "Spesa"}) {
		t.Errorf("%v", names)
	}
	sections, _ := ot.Ari.Session.Sections(ctx)
	fields, _ := ot.Ari.Session.Fields(ctx)
	if len(sections) != 14 || len(fields) != 8 {
		t.Errorf("%d sections, %d fields", len(sections), len(fields))
	}
	seen, _ := ot.Sam.Session.Projects(ctx)
	if n := len(slices.DeleteFunc(seen, func(p opentodo.Project) bool { return p.WorkspaceID != ot.WorkspaceID })); n != 4 {
		t.Errorf("Sam sees %d lists", n)
	}
	// A list that was deleted is made again; the others stay.
	if err := ot.Ari.Session.PatchProject(ctx, chores, map[string]any{"deleted_at": time.Now().UnixMilli()}); err != nil {
		t.Fatal(err)
	}
	if h, err := home.Read(ctx, Actor{ID: ot.Ari.ID, Caller: ot.Ari.Session}); err != nil || !slices.Equal(h.Missing, []string{"chores"}) || len(h.Aisles) != 9 {
		t.Errorf("%+v, %v", h, err)
	}
	if err := home.Prepare(ctx, ot.Ari.Session, ot.WorkspaceID, "it", nil); err != nil {
		t.Fatal(err)
	}
	ari := Actor{ID: ot.Ari.ID, Caller: ot.Ari.Session}
	h, err := home.Read(ctx, ari)
	if err != nil || len(h.Missing) != 0 {
		t.Fatalf("%+v, %v", h, err)
	}
	// The aisles are only a start: one that was removed stays removed.
	if _, err := home.RemoveSection(ctx, ari, "", h.Aisles[0].ID); err != nil {
		t.Fatal(err)
	}
	if err := home.Prepare(ctx, ot.Ari.Session, ot.WorkspaceID, "it", nil); err != nil {
		t.Fatal(err)
	}
	if h, err := home.Read(ctx, ari); err != nil || len(h.Aisles) != 8 {
		t.Errorf("%+v, %v", h, err)
	}
}

// A shopping list that was divided before keeps its own sections; one without any gets the first aisles.
func TestPrepareKeepsSections(t *testing.T) {
	for _, own := range []int{0, 1} {
		ot := opentodotest.Start(t)
		s, _, err := store.Open(ctx, t.TempDir(), "")
		if err != nil {
			t.Fatal(err)
		}
		home := &Home{Store: s, Now: time.Now}
		if err := s.SetWorkspace(ctx, ot.WorkspaceID); err != nil {
			t.Fatal(err)
		}
		p, err := ot.Ari.Session.CreateProject(ctx, opentodo.Project{Name: "Groceries", WorkspaceID: ot.WorkspaceID})
		if err != nil {
			t.Fatal(err)
		}
		for range own {
			if _, err := ot.Ari.Session.CreateSection(ctx, opentodo.Section{ProjectID: p.ID, Name: "Market"}); err != nil {
				t.Fatal(err)
			}
		}
		if err := home.Prepare(ctx, ot.Ari.Session, ot.WorkspaceID, "en", map[string]string{"shopping": p.ID}); err != nil {
			t.Fatal(err)
		}
		h, err := home.Read(ctx, Actor{ID: ot.Ari.ID, Caller: ot.Ari.Session})
		if want := map[int]int{0: 9, 1: 1}[own]; err != nil || len(h.Aisles) != want {
			t.Errorf("%d sections before: %+v, %v", own, h.Aisles, err)
		}
	}
}

// A few years of chores must not make the screen on the wall slow.
func TestSpeed(t *testing.T) {
	if os.Getenv("OTF_TEST_SPEED") == "" {
		t.Skip("set OTF_TEST_SPEED to make 5,000 tasks, which takes minutes")
	}
	f := setUp(t)
	var l Lists
	f.ok(f.home.Store.Lists(ctx, &l))
	f.add(ChoreInput{Title: "Dishes", Repeat: daily})
	const total, at = 5000, 20
	var wg sync.WaitGroup
	errs := make([]error, at)
	done := time.Now().AddDate(0, -1, 0).UnixMilli()
	for i := range at {
		wg.Go(func() {
			for range total / at {
				made, err := f.ari.Caller.CreateTask(ctx, map[string]any{"title": "Old", "project_id": l.Chores})
				if err == nil {
					_, err = f.ari.Caller.PatchTask(ctx, made.ID, map[string]any{"completed_at": done})
				}
				if err != nil {
					errs[i] = err
					return
				}
			}
		})
	}
	wg.Wait()
	f.ok(errors.Join(errs...))
	var took [5]time.Duration
	for i := range took {
		start := time.Now()
		if h := f.read(); len(h.Chores) != 1 || len(h.Completions) != 0 {
			f.Fatalf("%d chores, %d finished", len(h.Chores), len(h.Completions))
		}
		took[i] = time.Since(start)
	}
	slices.Sort(took[:])
	t.Logf("one read with %d finished chores: %v", total, took)
	if took[2] > time.Second {
		t.Errorf("a read takes %v", took[2])
	}
}
