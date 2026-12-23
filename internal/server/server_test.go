package server

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/store"
)

const home = "https://family.example.com"

var (
	now = time.Date(2026, 12, 14, 8, 0, 0, 0, time.UTC)
	ari = store.Person{ID: "ari", Name: "Ari", Token: "otw_planted-token", TokenID: "t1"}
)

func newServer(t *testing.T) (*Server, *bytes.Buffer) {
	t.Helper()
	return newServerFor(t, &url.URL{Scheme: "http", Host: "127.0.0.1:1"})
}

func newServerFor(t *testing.T, openTodo *url.URL) (*Server, *bytes.Buffer) {
	t.Helper()
	st, _, err := store.Open(context.Background(), t.TempDir(), "")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = st.Close() })
	address, _ := url.Parse(home)
	var log bytes.Buffer
	return New(Config{
		PublicURL: address, OpenTodoURL: openTodo, Store: st, Now: func() time.Time { return now },
		Log: slog.New(slog.NewTextHandler(&log, &slog.HandlerOptions{Level: slog.LevelDebug})),
		App: fstest.MapFS{"index.html": {Data: []byte("<p>app")}, "assets/a-1.js": {Data: []byte("1")}, ".keep": {}, "manifest.json": {Data: []byte(`{"id":"/","name":"OpenTodo Family","start_url":"/","display":"standalone"}`)}},
	}), &log
}

func ask(s *Server, method, path, body string, change ...func(*http.Request)) *httptest.ResponseRecorder {
	r := httptest.NewRequest(method, path, strings.NewReader(body))
	r.Header.Set("Origin", home)
	for _, c := range change {
		c(r)
	}
	w := httptest.NewRecorder()
	s.ServeHTTP(w, r)
	return w
}

func as(t *testing.T, s *Server, p store.Person) func(*http.Request) {
	t.Helper()
	secret, _, err := s.Store.Create(context.Background(), p, "Phone", now)
	if err != nil {
		t.Fatal(err)
	}
	return func(r *http.Request) { r.AddCookie(s.cookie(secret)) }
}

func TestEveryRouteIsClosedUnlessDeclaredPublic(t *testing.T) {
	s, _ := newServer(t)
	// A new public route is a decision: add it here too.
	open := map[string]bool{"GET /healthz": true, "/": true, "GET /api/status": true,
		"POST /api/sign-in": true, "POST /api/sign-in/code": true, "POST /api/sign-in/token": true, "POST /api/sign-in/link": true,
		"POST /api/setup/start": true, "POST /api/setup/code": true, "POST /api/setup/address": true, "POST /api/setup/plan": true, "POST /api/setup/finish": true, "POST /api/setup/create": true}
	for _, r := range s.routes {
		if (r.policy.kind == "public") != open[r.pattern] {
			t.Errorf("%s is %q", r.pattern, r.policy.kind)
		}
		if r.policy.kind == "public" {
			continue
		}
		method, path, found := strings.Cut(r.pattern, " ")
		if !found {
			method, path = "POST", r.pattern
		}
		if got := ask(s, method, strings.NewReplacer("{", "", "}", "").Replace(path), "{}"); got.Code != http.StatusUnauthorized {
			t.Errorf("%s answers %d to someone signed out", r.pattern, got.Code)
		}
	}
	there, missing := ask(s, "GET", "/api/devices", ""), ask(s, "GET", "/api/nothing", "")
	if there.Code != missing.Code || there.Body.String() != missing.Body.String() {
		t.Error("someone signed out can tell what exists")
	}
}

func TestRouteWithoutPolicyStopsTheStart(t *testing.T) {
	s, _ := newServer(t)
	for _, p := range []policy{{}, public("")} {
		func() {
			defer func() {
				if recover() == nil {
					t.Errorf("%+v was accepted", p)
				}
			}()
			s.handle("GET /api/new", p, s.health)
		}()
	}
}

func TestOtherSitesCannotAct(t *testing.T) {
	s, _ := newServer(t)
	called := false
	s.handle("POST /api/change", signedIn, func(http.ResponseWriter, *http.Request, *visitor) error { called = true; return nil })
	me := as(t, s, ari)
	for _, from := range []string{"https://evil.example", "null", "", "http://family.example.com", "https://family.example.com.evil.example"} {
		got := ask(s, "POST", "/api/change", "{}", me, func(r *http.Request) { r.Header.Set("Origin", from) })
		if got.Code != http.StatusForbidden || called {
			t.Errorf("from %q: %d, called %v", from, got.Code, called)
		}
	}
	if ask(s, "POST", "/api/change", "{}", me); !called {
		t.Error("its own page is refused too")
	}
}

func TestHeadersAreOnEveryAnswer(t *testing.T) {
	s, _ := newServer(t)
	for _, path := range []string{"/", "/api/devices", "/missing"} {
		h := ask(s, "GET", path, "").Header()
		if !strings.Contains(h.Get("Content-Security-Policy"), "frame-ancestors 'none'") || h.Get("X-Content-Type-Options") != "nosniff" ||
			h.Get("Strict-Transport-Security") == "" || h.Get("Referrer-Policy") != "no-referrer" {
			t.Errorf("%s: %v", path, h)
		}
	}
}

func TestErrorsTellNothingInternal(t *testing.T) {
	s, log := newServer(t)
	s.handle("POST /api/fails", signedIn, func(_ http.ResponseWriter, r *http.Request, v *visitor) error {
		var body struct{ Password string }
		if err := read(r, &body); err != nil {
			return err
		}
		return errors.New("dial tcp 10.0.0.3:8080")
	})
	s.handle("POST /api/panics", signedIn, func(_ http.ResponseWriter, _ *http.Request, v *visitor) error { panic(v.person.Token) })
	me := as(t, s, ari)
	for _, path := range []string{"/api/fails", "/api/panics"} {
		got := ask(s, "POST", path, `{"password":"planted-password"}`, me)
		if got.Code != 500 || strings.Contains(got.Body.String(), "10.0.0.3") || !strings.Contains(got.Body.String(), `"code":"internal"`) {
			t.Errorf("%s: %d %s", path, got.Code, got.Body)
		}
	}
	if !strings.Contains(log.String(), "/api/fails") {
		t.Error("the error is not in the log")
	}
	for _, secret := range []string{"planted-password", "planted-token"} {
		if strings.Contains(log.String(), secret) {
			t.Errorf("the log holds %s", secret)
		}
	}
	if got := ask(s, "POST", "/api/fails", `{"password":"`+strings.Repeat("x", maxBody)+`"}`, me); got.Code != http.StatusRequestEntityTooLarge {
		t.Errorf("a huge body: %d", got.Code)
	}
	if got := ask(s, "POST", "/api/fails", `{"other":1}`, me); got.Code != http.StatusBadRequest {
		t.Errorf("an unknown field: %d", got.Code)
	}
}

func TestSavedIconOpensItsPage(t *testing.T) {
	s, _ := newServer(t)
	for query, want := range map[string][3]string{
		"":                         {"/", "/", "OpenTodo Family"},
		"?at=meals&name=Pasti":     {"/?at=meals", "/#/meals", "Pasti"},
		"?at=lists/a-1&name=":      {"/?at=lists/a-1", "/#/lists/a-1", "OpenTodo Family"},
		"?at=//evil.example&name=": {"/", "/", "OpenTodo Family"},
		"?at=settings&name=A":      {"/", "/", "OpenTodo Family"},
	} {
		w := ask(s, "GET", "/manifest.json"+query, "")
		var m map[string]string
		if err := json.Unmarshal(w.Body.Bytes(), &m); err != nil {
			t.Fatal(err)
		}
		if got := [3]string{m["id"], m["start_url"], m["name"]}; got != want || m["display"] != "standalone" {
			t.Errorf("%q: %v", query, m)
		}
	}
}

func TestAppFiles(t *testing.T) {
	s, _ := newServer(t)
	for _, c := range []struct {
		path, cache string
		status      int
	}{
		{"/", "no-cache", 200}, {"/assets/a-1.js", "public, max-age=31536000, immutable", 200},
		{"/assets/gone.js", "", 404}, {"/assets", "", 404}, {"/.keep", "", 404},
	} {
		got := ask(s, "GET", c.path, "")
		if got.Code != c.status || got.Header().Get("Cache-Control") != c.cache {
			t.Errorf("%s: %d, %q", c.path, got.Code, got.Header().Get("Cache-Control"))
		}
	}
}

func TestSignedInCookie(t *testing.T) {
	s, _ := newServer(t)
	got := ask(s, "GET", "/api/status", "", as(t, s, ari))
	if got.Code != 200 || !strings.Contains(got.Body.String(), `"name":"Ari"`) || strings.Contains(got.Body.String(), "otw_") {
		t.Errorf("%d %s", got.Code, got.Body)
	}
	c := s.cookie("x")
	if !c.Secure || !c.HttpOnly || !strings.HasPrefix(c.Name, "__Host-") {
		t.Errorf("%+v", c)
	}
}
