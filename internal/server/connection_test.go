package server

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"net/http/httputil"
	"net/url"
	"regexp"
	"strings"
	"sync/atomic"
	"testing"

	"github.com/OpenTodoApp/OpenTodoFamily/internal/opentodo/opentodotest"
)

var codeInLog = regexp.MustCompile(`code=([A-Z0-9-]{14})`)

// elsewhere serves something on an address of its own and counts who asks.
func elsewhere(t *testing.T, h http.Handler) (address string, asked *atomic.Int32) {
	t.Helper()
	asked = new(atomic.Int32)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { asked.Add(1); h.ServeHTTP(w, r) }))
	t.Cleanup(srv.Close)
	return srv.URL, asked
}

func says(body string) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = io.WriteString(w, body)
	})
}

func TestTheConnection(t *testing.T) {
	ctx := context.Background()
	ot := opentodotest.Start(t)
	s, log := newServerFor(t, nil) // started without an address
	lastCode := func() string {
		all := codeInLog.FindAllStringSubmatch(log.String(), -1)
		if len(all) == 0 {
			t.Fatal("no code in the log")
		}
		return all[len(all)-1][1]
	}
	setupCode, err := s.SetupCode(ctx)
	if err != nil {
		t.Fatal(err)
	}
	type told struct {
		Address, Link, Version, Email string
		Fixed                         bool
	}
	give := func(code, address string) *httptest.ResponseRecorder {
		return ask(s, "POST", "/api/setup/address", js(map[string]string{"setupCode": code, "address": address}))
	}
	old, _ := elsewhere(t, says(`{"status":"ok","version":"v1.17.4"}`))
	other, _ := elsewhere(t, says(`{"status":"ok"}`))
	website, asked := elsewhere(t, says(`<h1>Hello</h1>`))

	t.Run("setup asks for the address", func(t *testing.T) {
		var first struct {
			Fixed   bool
			Address string
		}
		decode(t, ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode})), &first)
		if first.Fixed || first.Address != "" {
			t.Errorf("%+v", first)
		}
		if got := give("AAAA-AAAA-AAAA", website); code(t, got) != "setup_code" || asked.Load() != 0 {
			t.Error("a wrong code reached the address", got.Body)
		}
		for address, want := range map[string]string{
			"todo.example.com": "address", "https://x.example.com/path": "address", "http://1.1.1.1": "address_plain",
			"http://127.0.0.1:1": "address_silent", website: "address_silent", other: "address_silent", old: "address_old",
		} {
			if got := give(setupCode, address); code(t, got) != want {
				t.Errorf("%s: %s", address, got.Body)
			}
		}
		if s.address() != "" {
			t.Error("kept a refused address")
		}
		if got := give(setupCode, ot.URL.String()+"/"); got.Code != http.StatusOK || s.address() != ot.URL.String() {
			t.Fatal(got.Body)
		}
	})

	connect := func(workspace string) func(*http.Request) {
		t.Helper()
		setupCode, _ := s.SetupCode(ctx)
		var started struct{ Setup string }
		decode(t, ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode, "email": ot.Ari.Email, "password": opentodotest.Password})), &started)
		done := ask(s, "POST", "/api/setup/finish", js(map[string]any{"setup": started.Setup, "workspace": workspace, "lang": "en", "device": "Phone"}))
		if done.Code != http.StatusOK {
			t.Fatal(done.Body)
		}
		return cookieOf(done)
	}
	phone := connect(ot.WorkspaceID)
	tablet := onDevice(t, s, ot.Sam, "Kitchen", true)

	t.Run("is shown", func(t *testing.T) {
		var got told
		decode(t, ask(s, "GET", "/api/connection", "", phone), &got)
		if got.Address != ot.URL.String() || !(strings.HasPrefix(got.Version, "1.") || strings.HasPrefix(got.Version, "dev")) || got.Email != ot.Ari.Email || got.Fixed || got.Link != "" {
			t.Errorf("%+v", got)
		}
		got = told{}
		decode(t, ask(s, "GET", "/api/connection", "", tablet), &got)
		if got.Email != "" {
			t.Error("the shared screen names an account")
		}
		if got := give(setupCode, ot.URL.String()); code(t, got) != "setup_over" {
			t.Error("setup still changes the address", got.Body)
		}
	})

	ask2 := func(path string, in map[string]string, who func(*http.Request)) *httptest.ResponseRecorder {
		return ask(s, "POST", path, js(in), who)
	}
	same, _ := elsewhere(t, httputil.NewSingleHostReverseProxy(ot.URL))

	t.Run("follows OpenTodo to another address", func(t *testing.T) {
		if got := ask2("/api/connection", map[string]string{"code": "", "address": same}, phone); code(t, got) != "setup_code" {
			t.Error("changed before a code was made", got.Body)
		}
		if got := ask2("/api/connection/code", nil, tablet); code(t, got) != "not_here" {
			t.Error(got.Body)
		}
		ask2("/api/connection/code", nil, phone)
		right := lastCode()
		ask2("/api/connection/code", nil, phone)
		if right == setupCode || lastCode() != right {
			t.Error("the code is not one of its own, or changed while someone was typing it")
		}
		asked.Store(0)
		if got := ask2("/api/connection", map[string]string{"code": setupCode, "address": website}, phone); code(t, got) != "setup_code" || asked.Load() != 0 {
			t.Error("a wrong code reached the address", got.Body)
		}
		other := opentodotest.Start(t)
		if got := ask2("/api/connection", map[string]string{"code": right, "address": other.URL.String()}, phone); code(t, got) != "address_other" || s.address() != ot.URL.String() {
			t.Error(got.Body)
		}
		if got := ask2("/api/connection", map[string]string{"code": right, "address": same}, tablet); code(t, got) != "not_here" {
			t.Error(got.Body)
		}
		var got told
		decode(t, ask2("/api/connection", map[string]string{"code": strings.ToLower(right), "address": same}, phone), &got)
		kept, err := s.Store.OpenTodoAddress(ctx)
		if err != nil || got.Address != same || kept.String() != same {
			t.Error(got, kept, err)
		}
		if got := ask(s, "GET", "/api/household", "", tablet); got.Code != http.StatusOK {
			t.Error("the others have to sign in again", got.Body)
		}
		if got := ask2("/api/connection", map[string]string{"code": right, "address": ot.URL.String()}, phone); code(t, got) != "setup_code" {
			t.Error("the code worked twice", got.Body)
		}
	})

	t.Run("OpenTodo is away", func(t *testing.T) {
		defer s.openTodo.Move(s.openTodo.Base())
		s.openTodo.Move(&url.URL{Scheme: "http", Host: "127.0.0.1:1"})
		var got told
		decode(t, ask(s, "GET", "/api/connection", "", phone), &got)
		if got.Version != "" || got.Address != "http://127.0.0.1:1" {
			t.Errorf("%+v", got)
		}
		ask2("/api/connection/code", nil, phone)
		decode(t, ask2("/api/connection", map[string]string{"code": lastCode(), "address": same}, phone), &got)
		if got.Version == "" || got.Address != same {
			t.Errorf("%+v", got)
		}
	})

	t.Run("set on the server", func(t *testing.T) {
		if got := ask(s, "GET", "/api/status", "").Body.String(); strings.Contains(got, "openTodo") {
			t.Error("a name of the server's own:", got)
		}
		s.AddressFixed, s.OpenTodoLink = true, &url.URL{Scheme: "https", Host: "todo.example.com"}
		defer func() { s.AddressFixed, s.OpenTodoLink = false, nil }()
		ask2("/api/connection/code", nil, phone)
		if got := ask2("/api/connection", map[string]string{"code": lastCode(), "address": ot.URL.String()}, phone); code(t, got) != "address_fixed" {
			t.Error(got.Body)
		}
		var got told
		decode(t, ask(s, "GET", "/api/connection", "", phone), &got)
		if !got.Fixed || got.Link != "https://todo.example.com" {
			t.Errorf("%+v", got)
		}
		if got := ask(s, "GET", "/api/status", "").Body.String(); !strings.Contains(got, `"openTodo":"todo.example.com"`) {
			t.Error(got)
		}
	})

	t.Run("is ended, and another workspace connected", func(t *testing.T) {
		var before, after struct{ Projects []struct{ ID string } }
		ot.Get(t, ot.Ari, "/projects", &before)
		ask2("/api/connection/code", nil, phone)
		right := lastCode()
		if got := ask2("/api/connection/end", map[string]string{"code": right}, tablet); code(t, got) != "not_here" {
			t.Error(got.Body)
		}
		if got := ask2("/api/connection/end", map[string]string{"code": right}, phone); got.Code != http.StatusOK {
			t.Fatal(got.Body)
		}
		ot.Get(t, ot.Ari, "/projects", &after)
		if len(before.Projects) != len(after.Projects) {
			t.Error("something is gone from OpenTodo")
		}
		if got := ask2("/api/connection/end", map[string]string{"code": right}, phone); got.Code != http.StatusUnauthorized {
			t.Error(got.Body)
		}
		if got := ask(s, "GET", "/api/household", "", tablet); got.Code != http.StatusUnauthorized {
			t.Error("the tablet is still signed in")
		}
		if got := ask(s, "POST", "/api/setup/start", js(map[string]string{"setupCode": setupCode})); code(t, got) != "setup_code" {
			t.Error("the first code works again", got.Body)
		}
		if next, _ := s.SetupCode(ctx); lastCode() != next {
			t.Error("the new code is not in the log")
		}
		var workspace struct{ ID string }
		ot.Post(t, ot.Ari, "/workspaces", map[string]any{"name": "By the sea"}, &workspace)
		var h struct{ Name string }
		decode(t, ask(s, "GET", "/api/household", "", connect(workspace.ID)), &h)
		if h.Name != "By the sea" {
			t.Error(h.Name)
		}
	})
}

func TestTheLinkIsOneAPhoneCanOpen(t *testing.T) {
	s, _ := newServer(t)
	for address, want := range map[string]string{
		"http://opentodo:8080": "", "http://localhost:8080": "", "http://127.0.0.1:8080": "", "http://[::1]:8080": "",
		"http://192.168.1.10:8080": "http://192.168.1.10:8080", "https://todo.example.com": "https://todo.example.com",
	} {
		u, _ := url.Parse(address)
		s.openTodo.Move(u)
		if got := s.link(nil); got != want {
			t.Errorf("%s: %q", address, got)
		}
		if got := ask(s, "GET", "/api/status", "").Body.String(); strings.Contains(got, "openTodo") {
			t.Error("said before the home is set up:", got)
		}
	}
}

func TestTheLinkToAnOpenTodoBesideFamilyUsesFamilysHost(t *testing.T) {
	s, _ := newServer(t)
	s.OpenTodoPort = "8080"
	u, _ := url.Parse("http://opentodo:8080")
	s.openTodo.Move(u)
	for host, want := range map[string]string{"192.168.1.5:3000": "http://192.168.1.5:8080", "family.local": "http://family.local:8080", "[fd00::5]:3000": "http://[fd00::5]:8080"} {
		r := httptest.NewRequest("GET", "/api/connection", nil)
		r.Host = host
		if got := s.link(r); got != want {
			t.Errorf("%s: %q", host, got)
		}
	}
	if got := s.link(nil); got != "" {
		t.Error("made a link without a request:", got)
	}
}
