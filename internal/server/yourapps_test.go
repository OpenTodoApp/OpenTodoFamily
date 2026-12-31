package server

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

// listing is an OpenTodo that only has the list of apps, or is from before it, or is silent.
type listing struct {
	mu                sync.Mutex
	others            []opentodo.App
	self              map[string]string // where this app said it is, by token
	puts, asked       int
	old, silent, full bool
}

func (f *listing) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.asked++
	who := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
	switch at := r.Method + " " + r.URL.Path; {
	case f.silent:
		w.WriteHeader(http.StatusBadGateway)
		return
	case f.old:
		w.WriteHeader(http.StatusNotFound)
		return
	case at == "PUT /api/v1/apps/self" && f.full:
		w.WriteHeader(http.StatusBadRequest)
		return
	case at == "PUT /api/v1/apps/self":
		var a opentodo.App
		if err := json.NewDecoder(r.Body).Decode(&a); err != nil || a.App != "family" {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		f.self[who] = a.URL
		f.puts++
	case at == "DELETE /api/v1/apps/self":
		delete(f.self, who)
		w.WriteHeader(http.StatusNoContent)
		return
	case at != "GET /api/v1/apps":
		w.WriteHeader(http.StatusTeapot)
		return
	}
	list := append([]opentodo.App{}, f.others...)
	if u := f.self[who]; u != "" {
		list = append(list, opentodo.App{App: "family", URL: u})
	}
	_ = json.NewEncoder(w).Encode(map[string]any{"apps": list})
}

func (f *listing) set(do func()) {
	f.mu.Lock()
	defer f.mu.Unlock()
	do()
}

func TestYourApps(t *testing.T) {
	f := &listing{self: map[string]string{}, others: []opentodo.App{{App: "people", URL: "https://people.example"}, {App: "read", URL: "https://read.example/"},
		{App: "family", URL: "https://cabin.example"}, {App: "read", URL: "javascript:alert(1)"}, {App: "No!", URL: "https://no.example"}, {App: "wall", URL: "https://wall.example"}, {App: "opentodo", URL: "https://todo.example"}}}
	srv := httptest.NewServer(f)
	t.Cleanup(srv.Close)
	base, _ := url.Parse(srv.URL)
	s, log := newServerFor(t, base)
	s.OpenTodoLink, _ = url.Parse("https://link.example")
	at := now
	s.Now = func() time.Time { return at }
	sam := store.Person{ID: "sam", Name: "Sam", Token: "otw_sams", TokenID: "t2"}
	aris, sams := as(t, s, ari), as(t, s, sam)
	want := func(when string, who func(*http.Request), list string) {
		t.Helper()
		var got struct{ Apps []opentodo.App }
		decode(t, ask(s, "GET", "/api/apps", "", who), &got)
		var out []string
		for _, a := range got.Apps {
			out = append(out, a.App+" "+a.URL)
		}
		if text := strings.Join(out, ", "); text != list {
			t.Errorf("%s: %q, want %q", when, text, list)
		}
	}
	said := func(when, who string, puts int) {
		t.Helper()
		f.set(func() {
			if got := f.self[ari.Token] + " " + f.self[sam.Token]; got != who || f.puts != puts {
				t.Errorf("%s: OpenTodo has %q after %d, want %q after %d", when, got, f.puts, who, puts)
			}
		})
	}
	const all = "opentodo https://todo.example, family https://cabin.example, read https://read.example, wall https://wall.example, people https://people.example"

	want("signed in", aris, all)
	said("signed in", home+" ", 1)
	want("each with their own token", sams, all)
	said("each with their own token", home+" "+home, 2)

	// What was read is kept for a while, and longer when OpenTodo is silent, which is not asked again each time.
	f.set(func() { f.others, f.asked = f.others[1:], 0 })
	want("at once", aris, all)
	at = at.Add(appsFresh)
	f.set(func() { f.silent = true })
	want("silent", aris, all)
	asked := f.asked
	want("still silent", aris, all)
	if f.asked != asked {
		t.Error("a silent OpenTodo is asked again at once")
	}
	f.set(func() { f.silent = false })
	at = at.Add(appsFresh)
	want("back", aris, strings.TrimSuffix(all, ", people https://people.example"))
	said("back", home+" "+home, 2)

	// Once a day, also for those who do not open the app.
	at = at.Add(appsPut)
	if err := s.tellApps(context.Background()); err != nil {
		t.Fatal(err)
	}
	said("a day later", home+" "+home, 4)
	if err := s.tellApps(context.Background()); err != nil {
		t.Fatal(err)
	}
	said("not again", home+" "+home, 4)

	// A list with no room still says the others, and one from before says nothing: then OpenTodo is where a phone finds it.
	at = at.Add(appsPut)
	f.set(func() { f.full, f.others = true, f.others[:1] })
	want("full", aris, "opentodo https://link.example, read https://read.example")
	f.set(func() { f.full, f.old = false, true })
	at = at.Add(appsFresh)
	want("old", aris, "opentodo https://link.example")
	s.OpenTodoLink = nil
	want("old, and only this server knows where it is", aris, "")
	f.set(func() { f.old = false })

	// The last device of a person: off the list. The other person's stays.
	at = at.Add(appsFresh)
	want("again", aris, "read https://read.example")
	second := as(t, s, ari)
	if got := ask(s, "POST", "/api/sign-out", "{}", aris); got.Code != http.StatusOK {
		t.Fatal(got.Body)
	}
	said("one device left", home+" "+home, 5)
	if got := ask(s, "POST", "/api/sign-out", "{}", second); got.Code != http.StatusOK {
		t.Fatal(got.Body)
	}
	said("signed out", " "+home, 5)
	at = at.Add(store.Lasts)
	gone, err := s.Store.EndExpired(context.Background(), at)
	if err != nil || len(gone) != 1 {
		t.Fatal(gone, err)
	}
	s.leaveApps(context.Background(), gone...)
	said("not used for long", " ", 5)
	if strings.Contains(log.String(), "otw_") {
		t.Error("the log holds a token")
	}
}

func TestNoAppsForWhoeverIsNotOnePerson(t *testing.T) {
	f := &listing{self: map[string]string{}, others: []opentodo.App{{App: "read", URL: "https://read.example"}}}
	srv := httptest.NewServer(f)
	t.Cleanup(srv.Close)
	base, _ := url.Parse(srv.URL)
	s, _ := newServerFor(t, base)
	tablet := as(t, s, ari)
	if got := ask(s, "POST", "/api/device/shared", "{}", tablet); got.Code != http.StatusOK {
		t.Fatal(got.Body)
	}
	if got := ask(s, "GET", "/api/apps", "", tablet); strings.TrimSpace(got.Body.String()) != `{"apps":[]}` || f.asked != 0 {
		t.Error("the shared screen:", got.Body, f.asked)
	}
	ctx := context.Background()
	link, err := s.Store.MakeHelper(ctx, store.Helper{PersonID: "kim", MakerID: ari.ID, Until: now.Add(time.Hour)})
	if err != nil {
		t.Fatal(err)
	}
	opened := ask(s, "POST", "/api/sign-in/link", js(map[string]string{"link": link}))
	if got := ask(s, "GET", "/api/apps", "", cookieOf(opened)); got.Code != http.StatusForbidden {
		t.Error("a helper:", got.Code, got.Body)
	}
}

func TestAppAddresses(t *testing.T) {
	// The same cases as OpenTodo's web/src/lib/apps.vectors.json.
	for in, want := range map[string]string{
		"https://read.example.com":                "https://read.example.com",
		"HTTPS://Read.Example.com:8443/Books//":   "https://read.example.com:8443/Books",
		"http://[fd00::1]:8081":                   "http://[fd00::1]:8081",
		"https://todo.müller.example":             "https://todo.müller.example",
		"":                                        "",
		"read.example.com":                        "",
		"javascript:alert(1)":                     "",
		"javascript://example.com/%0Aalert(1)":    "",
		"https://ada:secret@read.example.com":     "",
		"https://read.example.com?next=1":         "",
		"https://read.example.com/#today":         "",
		`https://read.example.com\@evil.example`:  "",
		"https://read.example.com/a b":            "",
		"https://read.example.com/\u202egro.live": "",
		"https://read.example.com:port":           "",
	} {
		if got, ok := (opentodo.App{App: "read", URL: in}).Clean(); got.URL != want || ok != (want != "") {
			t.Errorf("%q: %q, want %q", in, got.URL, want)
		}
	}
}

// With a real OpenTodo: a token of one workspace may do all of this, or the OpenTodo is from before the list.
func TestYourAppsInOpenTodo(t *testing.T) {
	ctx := context.Background()
	ot := opentodotest.Start(t)
	person, token := ot.Token(t, ot.Sam)
	s, _ := newServerFor(t, ot.URL)
	s.Now = time.Now
	in := store.Person{ID: ot.Sam.ID, Name: "Sam", Token: token.Secret, TokenID: token.ID}
	secret, _, err := s.Store.Create(ctx, in, "Phone", time.Now())
	if err != nil {
		t.Fatal(err)
	}
	me := func(r *http.Request) { r.AddCookie(s.cookie(secret)) }
	var got struct{ Apps []opentodo.App }
	decode(t, ask(s, "GET", "/api/apps", "", me), &got)
	list, err := person.Apps(ctx)
	if opentodo.IsStatus(err, http.StatusNotFound) {
		if len(got.Apps) != 0 { // it is on this machine, where no phone finds it
			t.Error(got.Apps)
		}
		t.Skip("this OpenTodo has no list of apps yet")
	}
	if err != nil {
		t.Fatal(err)
	}
	if text := fmt.Sprint(list); text != "[{opentodo https://todo.example.com} {family "+home+"}]" {
		t.Error("in OpenTodo:", text)
	}
	if text := fmt.Sprint(got.Apps); text != "[{opentodo https://todo.example.com}]" {
		t.Error("here:", text)
	}
	if got := ask(s, "POST", "/api/sign-out", "{}", me); got.Code != http.StatusOK {
		t.Fatal(got.Body)
	}
	if list, err := person.Apps(ctx); err != nil || len(list) != 1 {
		t.Error("signed out:", list, err)
	}
}
