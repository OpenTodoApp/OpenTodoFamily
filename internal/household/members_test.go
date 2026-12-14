package household

import (
	"net/http"
	"net/http/httptest"
	"net/http/httputil"
	"net/url"
	"slices"
	"sync/atomic"
	"testing"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

func (f *fixture) as(by Actor) *Household {
	f.Helper()
	h, err := f.home.Read(ctx, by)
	f.ok(err)
	return h
}

func (f *fixture) actor(p opentodotest.Person) Actor {
	caller, _ := f.ot.Token(f.T, p)
	return Actor{ID: p.ID, Caller: caller}
}

// reaches says how many of the home's lists a person has in OpenTodo.
func (f *fixture) reaches(p opentodotest.Person) int {
	f.Helper()
	projects, err := p.Session.Projects(ctx)
	f.ok(err)
	return len(slices.DeleteFunc(projects, func(p opentodo.Project) bool { return p.WorkspaceID != f.ot.WorkspaceID }))
}

func TestMembers(t *testing.T) {
	f := setUp(t)
	if h := f.as(f.ari); len(h.People) != 3 || len(h.Outside) != 0 || !h.CanInvite || f.read().CanInvite {
		f.Fatalf("a home from before has everyone: %+v", h)
	}
	mia := f.ot.Join(t, "Mia")
	mias := f.actor(mia)
	admit := func(by Actor, session *opentodo.Caller, as string, ids ...string) error {
		return f.home.Admit(ctx, by, session, Admission{People: ids, As: as})
	}

	// Whoever joins later is offered, and has nothing until they are added.
	f.ok(f.home.Renew(ctx, f.ot.Ari.Session, f.ot.WorkspaceID))
	if h := f.as(f.ari); len(h.People) != 3 || len(h.Outside) != 1 || h.Outside[0].Name != "Mia" || h.Outside[0].Ready || f.reaches(mia) != 0 {
		f.Fatalf("%+v", h.Outside)
	}
	if _, err := f.home.Read(ctx, mias); err != ErrGone {
		f.Error(err)
	}
	kitchen := f.sam
	kitchen.Shared = true
	if h := f.as(kitchen); len(h.Outside) != 0 || h.CanInvite {
		f.Errorf("%+v", h.Outside)
	}
	for _, c := range []struct {
		err  error
		want error
	}{
		{admit(f.ari, nil, "", mia.ID), errPassword},
		{admit(f.sam, f.ot.Sam.Session, "", mia.ID), errNotYours},
		{admit(kitchen, nil, "", mia.ID), errNotYours},
		{admit(f.ari, f.ot.Ari.Session, "", f.ot.Kai.ID), errMissing},
		{admit(f.ari, f.ot.Ari.Session, f.ot.Sam.ID, mia.ID), errMissing},
		{admit(mias, mia.Session, "", mia.ID), ErrGone},
	} {
		if c.err != c.want {
			f.Errorf("%v, want %v", c.err, c.want)
		}
	}
	for range 2 { // asked twice
		f.ok(admit(f.ari, f.ot.Ari.Session, "", mia.ID))
	}
	if h := f.as(mias); len(h.People) != 4 || len(h.Outside) != 0 || f.reaches(mia) != 4 {
		f.Fatalf("%+v", h.People)
	}

	// Out again: what was theirs is anyone's, and comes back with them.
	now := day(0)
	f.must(f.home.AddChore(ctx, f.ari, f.key(), ChoreInput{Title: "Rake", Day: now, HolderID: &mia.ID}))
	f.must(f.home.ChangePerson(ctx, mias, mia.ID, PersonInput{Icon: "moon", Hue: "blue"}))
	for _, id := range []string{f.ari.ID, f.sam.ID} {
		if _, err := f.home.RemovePerson(ctx, f.sam, id); err != errNotYours {
			f.Errorf("the owner, or oneself: %v", err)
		}
	}
	undo := f.must(f.home.RemovePerson(ctx, f.sam, mia.ID))
	f.want("Rake", now+" anyone")
	if h := f.read(); h.person(mia.ID) != nil || len(h.Outside) != 1 || !h.Outside[0].Ready || f.reaches(mia) != 4 {
		f.Errorf("%+v", h)
	}
	var lists Lists
	f.ok(f.home.Store.Lists(ctx, &lists))
	if _, err := mias.Caller.CreateTask(ctx, map[string]any{"title": "Mia", "project_id": lists.People, "assignee_id": mia.ID}); err != nil {
		f.Fatal(err)
	}
	if _, err := f.home.Read(ctx, mias); err != ErrGone {
		f.Error("let herself in:", err)
	}
	f.ok(undo(ctx, f.sam))
	f.want("Rake", now+" Mia")
	if p := f.read().person(mia.ID); p == nil || p.Icon != "moon" {
		f.Errorf("%+v", p)
	}

	// Whoever leaves the workspace loses the account here too. Their name and looks stay, as of someone without one, and are
	// theirs again if they come back.
	f.ot.Leave(t, mia)
	h := f.read()
	if left := h.named("Mia"); len(h.People) != 4 || len(h.Outside) != 0 || left == nil || left.Account || left.Icon != "moon" {
		f.Errorf("%+v", h)
	}
	f.ot.Return(t, mia)
	if h = f.read(); len(h.People) != 4 || h.person(mia.ID) != nil || len(h.Outside) != 1 || h.Outside[0].Ready {
		f.Errorf("%+v", h)
	}
	if err := admit(f.ari, f.ot.Ari.Session, "", mia.ID); err != errNameTaken {
		f.Error(err)
	}
	f.ok(admit(f.ari, f.ot.Ari.Session, h.named("Mia").ID, mia.ID))
	if h = f.read(); len(h.People) != 4 || h.person(mia.ID) == nil || h.person(mia.ID).Icon != "moon" || f.reaches(mia) != 4 {
		f.Errorf("%+v", h)
	}

	link, err := f.home.Invite(ctx, f.ari, f.ot.Ari.Session)
	if err != nil || len(link) < 20 {
		f.Error(link, err)
	}
	if _, err := f.home.Invite(ctx, f.ari, nil); err != errPassword {
		f.Error(err)
	}
	if _, err := f.home.Invite(ctx, f.sam, f.ot.Sam.Session); err != errNotYours {
		f.Error(err)
	}
}

// Someone without an account gets one, whatever happens on the way.
func TestFromANameToAnAccount(t *testing.T) {
	for _, loses := range []bool{false, true} {
		f := setUp(t)
		now := day(0)
		daily := &Repeat{Days: 1, From: "fixed"}
		f.must(f.home.AddRooms(ctx, f.ari, f.key(), []Room{{Name: "Pets"}}))
		pets := f.read().Areas[0].ID
		f.must(f.home.Hold(ctx, f.ari, pets, f.bo, true))
		f.must(f.home.Hold(ctx, f.ari, pets, f.ari.ID, true))
		f.must(f.home.AddRole(ctx, f.ari, f.key(), Role{Name: "Small"}, f.bo))
		f.add(ChoreInput{Title: "Dishes", HolderID: &f.bo, Repeat: daily})
		lent := f.add(ChoreInput{Title: "Table", HolderID: &f.bo, Repeat: daily})
		kitchen := f.ari
		kitchen.Shared = true
		f.must(f.home.GiveBack(ctx, kitchen, lent, f.bo))
		f.must(f.home.Take(ctx, f.sam, lent, f.sam.ID))
		f.must(f.home.SetMeal(ctx, f.ari, f.key(), now, f.mealtime("Dinner"), "Soup", &f.bo))
		mia := f.ot.Join(t, "Mia")

		proxy := httputil.NewSingleHostReverseProxy(f.ot.URL)
		var changes, allowed atomic.Int64
		front := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method != http.MethodGet {
				if changes.Add(1) > allowed.Load() {
					if loses {
						proxy.ServeHTTP(httptest.NewRecorder(), r) // it happens, and the app never hears
					}
					panic(http.ErrAbortHandler)
				}
			}
			proxy.ServeHTTP(w, r)
		}))
		u, _ := url.Parse(front.URL)
		_, token := f.ot.Token(t, f.ot.Ari)
		in, err := f.ot.Client.SignIn(ctx, f.ot.Ari.Email, opentodotest.Password)
		f.ok(err)
		by := Actor{ID: f.ari.ID, Caller: opentodo.New(u).WithToken(token.Secret)}
		f.ok(f.home.Store.SetPhoto(ctx, f.bo, []byte("a photo")))
		stops := 0
		for ; ; stops++ {
			changes.Store(0)
			allowed.Store(int64(stops))
			err := f.home.Admit(ctx, by, in.Session, Admission{People: []string{mia.ID}, As: f.bo})
			if err == nil {
				break
			}
			h := f.read()
			if bo := h.person(f.bo); stops > 40 || bo == nil && h.Outside[0].entry == "" {
				f.Fatalf("after %d: %v %+v", stops, err, h.People)
			}
			if h.person(f.bo) == nil {
				break // the last answer was lost: checked below
			}
		}
		front.Close()
		if f.read().person(mia.ID) == nil {
			f.ok(f.home.Admit(ctx, f.ari, in.Session, Admission{People: []string{mia.ID}}))
		}
		t.Logf("after %d stops", stops)
		h := f.read()
		p := h.person(mia.ID)
		if len(h.People) != 3 || h.person(f.bo) != nil || p == nil || p.Icon != "turtle" || p.Hue != "teal" || h.role(p.RoleID) == nil {
			f.Fatalf("%+v", h.People)
		}
		if photos, err := f.home.Store.Photos(ctx); err != nil || len(photos) != 1 || p.Photo == "" {
			f.Errorf("the photo did not go with Bo: %v %v", photos, err)
		}
		if !slices.Contains(h.Areas[0].HolderIDs, mia.ID) || len(h.Areas[0].HolderIDs) != 2 {
			f.Errorf("%+v", h.Areas)
		}
		f.want("Dishes", now+" Mia")
		f.want("Table", now+" Mia, today Sam")
		f.wantMeals(now + " Dinner Soup Mia")
		if f.as(f.actor(mia)) == nil || f.reaches(mia) != 4 {
			f.Error("Mia has no lists")
		}
	}
}
